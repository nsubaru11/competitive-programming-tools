// 計測の本体。
//   BENCH_VERSION=<版> bun harness/measure.ts --mode trace --n 1
// run.sh が使うのは record と trace。ほかのモードはシムでの参考計測。
// mode:
//   record  … 通信を録画する(全条件で1回ずつ開く)
//   perf    … 読み込み時のコスト。CDP の Performance.getMetrics とページ内の記録
//   idle    … 読み込み後に放置したときのコスト
//   profile … CPU プロファイルからスクリプトごとの時間を出す
//   memory  … GC 後に残るヒープと、サンプリングヒーププロファイラによるスクリプトごとの生存メモリ
//   trace   … DOM API を包み、要素ごとの重複アクセスを数える
import {appendFileSync, mkdirSync} from "node:fs";
import {dirname} from "node:path";
import {parseArgs} from "node:util";
import {createRequire} from "node:module";
import {loadConditions} from "./conditions.ts";
import {FixtureStore} from "./fixtures.ts";
import {OFFLINE_PAGES} from "./offline.ts";
import {buildInitScript} from "./inject.ts";
import {PAGES, PUBLIC_PAGES} from "./pages.ts";
import {resultsDir} from "./paths.ts";
import {join} from "node:path";
import type {CDPSession} from "playwright";
import type {CallFrame, CpuProfile, HeapNode, TrialRow} from "./types.ts";

const {chromium} = createRequire(import.meta.url)("playwright") as typeof import("playwright");

const {values: args} = parseArgs({
	options: {
		mode: {type: "string", default: "perf"},
		n: {type: "string", default: "1"},
		throttle: {type: "string", default: "1"},
		pages: {type: "string", default: Object.keys(PUBLIC_PAGES).join(",")},
		conds: {type: "string", default: "A,B_own,C_own,B_all,C_eq,C_default"},
		out: {type: "string"},
		idle: {type: "string", default: "20000"},
	},
});
const mode = args.mode;
const N = Number(args.n);
const throttle = Number(args.throttle);
const pageKeys = args.pages.split(",");
const condKeys = args.conds.split(",");
const conditions = loadConditions({
	analysisBuild: ["trace", "profile", "memory"].includes(mode)
		&& ["full", "equivalent-full"].includes(process.env.BENCH_PROFILE as string)
});
const SETTLE = throttle > 1 ? 6000 : 3000;
const out = args.out ?? join(resultsDir(), `${mode}-x${throttle}.jsonl`);
mkdirSync(dirname(out), {recursive: true});

const store = new FixtureStore();
let failures = 0;
const browser = await chromium.launch({args: ["--disable-features=Translate", "--no-first-run"]});

const LONGTASK_JS = /* language=JavaScript format=false */ `(() => { if (window.top !== window) return;
 window.__lt = {n: 0, total: 0, max: 0};
 try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { __lt.n++; __lt.total += e.duration; __lt.max = Math.max(__lt.max, e.duration); } }).observe({type: "longtask", buffered: true}); } catch {}
})();`;

const metricsOf = async (cdp: CDPSession) => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));

function aggregateProfile(profile: CpuProfile) {
	const byId = new Map(profile.nodes.map((n) => [n.id, n]));
	const parent = new Map<number, number>();
	for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
	const selfMs = new Map<number, number>();
	for (let i = 0; i < profile.samples.length; i++) {
		const dt = (profile.timeDeltas[i + 1] ?? 0) / 1000;
		selfMs.set(profile.samples[i], (selfMs.get(profile.samples[i]) || 0) + dt);
	}
	const byScript: Record<string, number> = {};
	const toolkitStacks: Record<string, number> = {};
	for (const [id, ms] of selfMs) {
		const node = byId.get(id)!;
		const url = node.callFrame.url;
		let bucket;
		const m = /^userscript:\/\/([^/]+)\//.exec(url);
		if (m) bucket = `us:${m[1]}`;
		else if (url) bucket = "page";
		else bucket = node.callFrame.functionName || "(native)";
		// ネイティブ関数(DOM API など)は呼び出し元の UserScript へ寄せる
		if (!m && !url) {
			for (let p = parent.get(id); p !== undefined; p = parent.get(p)) {
				const pu = byId.get(p)!.callFrame.url;
				const pm = /^userscript:\/\/([^/]+)\//.exec(pu);
				if (pm) {
					bucket = `us:${pm[1]}`;
					break;
				}
				if (pu) break;
			}
		}
		byScript[bucket] = (byScript[bucket] || 0) + ms;
		if (bucket === "us:CpToolkit") {
			const frames = [];
			for (let cur: number | undefined = id; cur !== undefined && frames.length < 25; cur = parent.get(cur)) {
				const cf: CallFrame = byId.get(cur)!.callFrame;
				if (cf.url.startsWith("userscript://CpToolkit/main")) frames.push(`${cf.lineNumber + 1}:${cf.columnNumber + 1}`);
			}
			const key = frames.join(" < ");
			toolkitStacks[key] = (toolkitStacks[key] || 0) + ms;
		}
	}
	return {byScript, toolkitStacks};
}

/** サンプリングヒーププロファイル(GC 後の生存オブジェクト)を、確保したスクリプトごとに集計する */
function aggregateHeap(profile: {head: HeapNode}, scriptUrls: Map<string, string>) {
	const urlOf = (cf: CallFrame) => cf.url || scriptUrls.get(cf.scriptId) || "";
	const byScript: Record<string, number> = {};
	const toolkitStacks: Record<string, number> = {};
	const walk = (node: HeapNode, ancestors: HeapNode[]): void => {
		const url = urlOf(node.callFrame);
		const m = /^userscript:\/\/([^/]+)\//.exec(url);
		const chain = [...ancestors, node];
		if (node.selfSize > 0) {
			let bucket = null;
			for (let i = chain.length - 1; i >= 0; i--) {
				const u = urlOf(chain[i].callFrame);
				const um = /^userscript:\/\/([^/]+)\//.exec(u);
				if (um) {
					bucket = `us:${um[1]}`;
					break;
				}
				if (u && !m) break; // ページ自身のスクリプトが確保したもの
			}
			bucket ??= url ? "page" : (node.callFrame.functionName || "(native)");
			byScript[bucket] = (byScript[bucket] || 0) + node.selfSize;
			if (bucket === "us:CpToolkit") {
				const frames = chain.filter((n) => urlOf(n.callFrame).startsWith("userscript://CpToolkit/main"))
					.reverse().slice(0, 25).map((n) => `${n.callFrame.lineNumber + 1}:${n.callFrame.columnNumber + 1}`);
				const key = frames.join(" < ");
				toolkitStacks[key] = (toolkitStacks[key] || 0) + node.selfSize;
			}
		}
		for (const c of node.children ?? []) walk(c, chain);
	};
	walk(profile.head, []);
	return {heapByScript: byScript, heapToolkitStacks: toolkitStacks};
}

async function runOnce(condKey: string, pageKey: string, iteration: number): Promise<TrialRow> {
	const url = PAGES[pageKey];
	const condition = conditions[condKey];
	const context = await browser.newContext({
		viewport: {width: 1600, height: 900},
		locale: "ja-JP",
		timezoneId: "Asia/Tokyo",
		bypassCSP: true,
		serviceWorkers: "block",
	});
	try {
		await store.attach(context, {record: mode === "record", offline: Object.hasOwn(OFFLINE_PAGES, pageKey)});
		const page = await context.newPage();
		const consoleErrors: string[] = [];
		page.on("pageerror", (e) => consoleErrors.push(String(e).slice(0, 300)));
		const {script, scripts} = buildInitScript(condition, url, {trace: mode === "trace"});
		await page.addInitScript(LONGTASK_JS);
		await page.addInitScript(script);
		const cdp = await context.newCDPSession(page);
		const scriptUrls = new Map<string, string>();
		await cdp.send("Performance.enable");
		if (throttle > 1) await cdp.send("Emulation.setCPUThrottlingRate", {rate: throttle});
		if (mode === "profile") {
			await cdp.send("Profiler.enable");
			await cdp.send("Profiler.setSamplingInterval", {interval: 100});
			await cdp.send("Profiler.start");
		}
		if (mode === "memory") {
			// 自前の eval で読み込んだスクリプトは、ヒーププロファイルに URL が載らないので scriptId から引く
			cdp.on("Debugger.scriptParsed", (e) => scriptUrls.set(e.scriptId, e.url));
			await cdp.send("Debugger.enable");
			await cdp.send("HeapProfiler.enable");
			await cdp.send("HeapProfiler.startSampling", {samplingInterval: 1024});
		}
		const t0 = Date.now();
		const response = await page.goto(url, {waitUntil: "load", timeout: 120000});
		if (!response?.ok()) throw new Error("対象ページの読み込みに失敗しました: " + pageKey);
		const loadWall = Date.now() - t0;
		await page.waitForTimeout(SETTLE);
		const metrics = await metricsOf(cdp);
		const row: TrialRow = {mode, cond: condKey, page: pageKey, iteration, throttle, scripts, loadWall, metrics};
		if (mode === "profile") {
			const {profile} = await cdp.send("Profiler.stop");
			Object.assign(row, aggregateProfile(profile as CpuProfile));
		}
		if (mode === "memory") {
			// GC を2回かけ、回収されずに残るものだけを数える
			await cdp.send("HeapProfiler.collectGarbage");
			await cdp.send("HeapProfiler.collectGarbage");
			row.afterGc = await metricsOf(cdp);
			row.domCounters = await cdp.send("Memory.getDOMCounters");
			const {profile} = await cdp.send("HeapProfiler.getSamplingProfile");
			await cdp.send("HeapProfiler.stopSampling");
			Object.assign(row, aggregateHeap(profile, scriptUrls));
		}
		if (mode === "idle") {
			await page.waitForTimeout(Number(args.idle));
			const after = await metricsOf(cdp);
			row.idleMs = Number(args.idle);
			row.idle = Object.fromEntries(Object.keys(after).map((k) => [k, after[k] - (metrics[k] ?? 0)]));
		}
		row.page_ = await page.evaluate(() => {
			const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
			return {
				us: window.__us ? {sync: window.__us.sync, started: Object.keys(window.__us.started), errors: window.__us.errors, gmxhr: window.__us.gmxhr} : null,
				marker: document.documentElement.dataset.cpToolkit ?? null,
				longtasks: window.__lt,
				dcl: nav?.domContentLoadedEventEnd,
				load: nav?.loadEventEnd,
				nodes: document.getElementsByTagName("*").length,
				trace: window.__trace ? window.__trace.dump() : undefined,
			};
		});
		row.pageErrors = consoleErrors;
		return row;
	} finally {
		await context.close();
	}
}

// 条件を順番に回し、時間による偏りを条件の間で均す
const total = N * pageKeys.length * condKeys.length;
for (let i = 0, done = 0; i < N; i++) {
	for (const pageKey of pageKeys) {
		for (const condKey of condKeys) {
			let row: TrialRow;
			try {
				row = await runOnce(condKey, pageKey, i);
			} catch (e) {
				row = {mode, cond: condKey, page: pageKey, iteration: i, throttle, failed: String(e).slice(0, 500)};
			}
			appendFileSync(out, `${JSON.stringify(row)}\n`);
			done++;
			if (row.failed) failures++;
			if (done % 10 === 0 || mode === "record") console.log(`[${mode} x${throttle}] ${done}/${total} ${pageKey} ${condKey} ${row.failed ? "FAILED " + row.failed : ""}`);
		}
	}
	if (mode === "record") store.save();
}
if (mode === "record") store.save();
if (failures || store.requiredFailures) process.exitCode = 1;
if (store.misses.size) console.log("fixture misses:", JSON.stringify([...store.misses.entries()].slice(0, 50), null, 1));
await browser.close();
