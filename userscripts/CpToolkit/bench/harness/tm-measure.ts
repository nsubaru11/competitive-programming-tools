// 実際の Tampermonkey に UserScript を入れて計測する。シムでは測れない、
// スクリプト1本ごとの注入や GM API の準備の負荷を含めた比較。
//   BENCH_VERSION=<版> bun harness/tm-measure.ts --crx <Tampermonkey を展開したフォルダ>
// mode:
//   cpu    … CPU プロファイル。Tampermonkey 自身と、スクリプトごと(CP Toolkit は機能ごと)の時間
//   memory … GC 後のヒープと、サンプリングヒーププロファイラによるスクリプトごとの生存メモリ
//   perf   … CDP Performance.getMetrics と Long Task(--throttle で CPU を遅くできる)
//   idle   … 読み込み後に放置したあいだの CPU 時間
// 条件ごとに Chromium のプロファイルを分け、Tampermonkey を入れたまま繰り返し開く。
// どの回も、計測のあとで「実際に動いたスクリプト」を Debugger から集めて記録する。
// perf と idle では、ブラウザ全体(拡張のバックグラウンド処理を含む)のプロセスごとの CPU 時間と
// メモリも /proc から読む(Linux のみ)。
import {appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import http from "node:http";
import {createRequire} from "node:module";
import {dirname, join} from "node:path";
import {parseArgs} from "node:util";
import {loadConditions} from "./conditions.ts";
import {loadRequire} from "./userscript.ts";
import {childrenOf, diffSnapshots, kindOf, PROC_OK, snapshot} from "./proc.ts";
import {trialKey} from "./plan.ts";
import {isValidTrial} from "./result.ts";
import {FixtureStore} from "./fixtures.ts";
import {PAGES, PUBLIC_PAGES} from "./pages.ts";
import {resultsDir, toolkitDir, WORK} from "./paths.ts";
import {OFFLINE_CHECKS} from "./offline.ts";
import type {AddressInfo} from "node:net";
import type {BrowserContext, CDPSession, Request as PwRequest, Response as PwResponse} from "playwright";
import type {CallFrame, CpuProfile, HeapNode, Identity, TrialRow, Userscript} from "./types.ts";

const {chromium} = createRequire(import.meta.url)("playwright") as typeof import("playwright");
const {values: args} = parseArgs({
	options: {
		crx: {type: "string"},
		profiles: {type: "string", default: join(WORK, "tm-profiles")},
		pages: {type: "string", default: Object.keys(PUBLIC_PAGES).join(",")},
		conds: {type: "string", default: "A,B_own,C_own,B_all,C_eq,C_default"},
		// 本数を変えた比較の条件。--extra-modes のモードでだけ測る(全モードで測ると時間がかかりすぎるため)
		"extra-conds": {type: "string", default: ""},
		"extra-modes": {type: "string", default: "cpu,memory"},
		// 条件とページの順番を無作為にする乱数の種。同じ種なら同じ順番になる
		seed: {type: "string", default: "1"},
		// 途中で止まった計測の続きから測る。出力のファイルにある回(失敗した回を除く)は飛ばす。
		// 同じ種なら順番も同じなので、止まる前と同じ順番の続きになる
		resume: {type: "boolean", default: false},
		out: {type: "string", default: join(resultsDir(), "tm")}, // <out>-<mode>-x<倍率>.jsonl に書く
		// 「モード:回数[:CPU を遅くする倍率]」をカンマで並べる。ブラウザを起動し直すと Tampermonkey の
		// スクリプトが動かなくなるので、全モードを1回の起動の中で続けて測る
		plan: {type: "string", default: "cpu:8,memory:5,perf:10,perf:6:4,idle:3"},
		"idle-pages": {type: "string", default: "top,contest,task,user"},
		idle: {type: "string", default: "15000"},
	},
});
const savedPlan: Identity | null = process.env.BENCH_RUN_FILE ? JSON.parse(readFileSync(process.env.BENCH_RUN_FILE, "utf8")).identity : null;
const analysisBuild = savedPlan?.trace === true;

interface PlannedStep {
	mode: string;
	n: number;
	throttle: number;
	pages?: string[];
	conds?: string[];
	idleMs?: number;
}

const PLAN: PlannedStep[] = savedPlan?.steps ?? args.plan.split(",").map((step) => {
	const [mode, n, rate = "1"] = step.split(":");
	return {mode, n: Number(n), throttle: Number(rate)};
});
// CP Toolkit は、ソースマップで機能へ割り振れる版(中身は配布物と同じ、整形なし)を入れる
const conditions = loadConditions({analysisBuild});
const scriptIdByTmName = new Map<string, string>();
const tmName = (name: string) => `${name.replace(/[() -]+/g, "-").replace(/-$/, "")}.user.js`;
for (const c of Object.values(conditions)) for (const s of c.scripts) scriptIdByTmName.set(tmName(s.name), s.id);
const LONGTASK_JS = /* language=JavaScript format=false */ `(() => { if (window.top !== window) return;
 window.__lt = {n: 0, total: 0};
 try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { __lt.n++; __lt.total += e.duration; } }).observe({type: "longtask", buffered: true}); } catch {}
})();`;
const store = new FixtureStore();

/** 試行の行。ヒーププロファイルは、集計したあとで取り除く */
interface TmRow extends TrialRow {
	heapProfile?: {head: HeapNode};
}

/** 再現できる乱数(mulberry32) */
function rng(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6D2B79F5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const random = rng(Number(args.seed));
const shuffle = <T>(a: T[]): T[] => {
	const x = [...a];
	for (let i = x.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[x[i], x[j]] = [x[j], x[i]];
	}
	return x;
};

/** ソースマップの位置合わせに失敗したなど、続けても意味のない誤り。計測を止める */
class FatalError extends Error {}

// UserScript を配る小さなサーバー。Tampermonkey は *.user.js への遷移を拾ってインストール画面を開く
const served = new Map<string, string>();
const server = http.createServer((req, res) => {
	const origin = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
	const url = URL.canParse(req.url as string, origin) ? new URL(req.url as string, origin) : null;
	const body = req.method === "GET" && url?.origin === origin ? served.get(url.pathname) : null;
	if (!body) {
		res.writeHead(404);
		return res.end();
	}
	res.writeHead(200, {"content-type": "text/javascript; charset=utf-8", "cache-control": "no-store"});
	res.end(body);
});
server.on("connect", (_request, socket) => socket.destroy());
await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
const port = (server.address() as AddressInfo).port;

/** CP Toolkit の設定(機能の ON/OFF)を、最初の起動の前に書いておく1行を足す */
function withSeed(script: Userscript): string {
	const code = script.code.replace(/^\/\/\s*@require\s+(\S+).*$/gm, (_line: string, url: string) => {
		const path = "/require/" + encodeURIComponent(url);
		served.set(path, loadRequire(url));
		return "// @require http://127.0.0.1:" + port + path;
	});
	if (!script.store?.settings) return code;
	const seed = '\nif (GM_getValue("settings") === undefined) GM_setValue("settings", ' + JSON.stringify(script.store.settings) + ');\n';
	return code.replace(/(\/\/\s*==\/UserScript==)/, (_line: string, header: string) => header + seed);
}

interface Env {
	context: BrowserContext;
	extId: string;
	browserPid: number | null;
	installed: string[];
}

async function launch(cond: string): Promise<Env> {
	const dir = join(args.profiles, cond);
	const before = PROC_OK ? new Set(childrenOf(process.pid)) : new Set();
	rmSync(dir, {recursive: true, force: true}); // 毎回入れ直す
	const fresh = true;
	mkdirSync(dir, {recursive: true});
	const context = await chromium.launchPersistentContext(join(dir, "profile"), {
		headless: true,
		channel: "chromium",
		viewport: {width: 1600, height: 900},
		locale: "ja-JP",
		timezoneId: "Asia/Tokyo",
		bypassCSP: true,
		proxy: {server: "http://127.0.0.1:" + port, bypass: "<-loopback>"},
		args: [`--disable-extensions-except=${args.crx}`, `--load-extension=${args.crx}`, "--enable-precise-memory-info"],
	});
	// この条件のブラウザのプロセス(起動の前後で増えた子プロセス)
	try {
		const browserPid = PROC_OK ? childrenOf(process.pid).find((p) => !before.has(p) && kindOf(p) === "browser") ?? null : null;
		let sw = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker", {timeout: 30000});
		const extId = new URL(sw.url()).host;
		await new Promise((r) => setTimeout(r, 3000)); // 拡張の起動を待つ
		// Chrome 138 以降は拡張ごとに「ユーザー スクリプトを許可」を ON にする必要がある。
		// 環境によっては起動し直すと外れるので、毎回確かめて OFF のときだけ押す
		const allowed = () => sw.evaluate(async () => {
			try {
				await chrome.userScripts.getScripts();
				return true;
			} catch {
				return false;
			}
		});
		if (!(await allowed())) {
			const p = await context.newPage();
			await p.goto(`chrome://extensions/?id=${extId}`);
			await p.locator("#allow-user-scripts").first().click();
			await p.waitForTimeout(2000);
			await p.close();
			if (!(await allowed())) throw new Error(`could not allow user scripts for ${cond}`);
		}
		if (fresh) {
			const installed = [];
			for (const s of conditions[cond].scripts) {
				const name = `${cond}/${s.id}.user.js`;
				served.set("/" + name, withSeed(s));
				// インストール画面のボタンが押せないことがまれにあるので、3回まで試す。
				// 2回目以降は、前の回で入っていれば「再インストール」になる
				for (let attempt = 1; ; attempt++) {
					const page = await context.newPage();
					try {
						await page.goto(`http://127.0.0.1:${port}/${name}`).catch(() => {});
						let askPage = null;
						for (let t = 0; t < 100 && !askPage; t++) {
							askPage = context.pages().find((pg) => pg.url().includes("/ask.html")) ?? null;
							if (!askPage) await new Promise((r) => setTimeout(r, 200));
						}
						if (!askPage) throw new Error(`install page did not open for ${name}: ${context.pages().map((pg) => pg.url()).join(" ")}`);
						// 押した直後にインストール画面が閉じると click が「閉じられた」で失敗するが、それはインストールできた印
						await Promise.all([
							askPage.waitForEvent("close", {timeout: 20000}),
							askPage.locator("input[type=button].install").first().click({timeout: 20000}).catch((e) => {
								if (!askPage.isClosed()) throw e;
							}),
						]);
						break;
					} catch (e) {
						if (attempt >= 3) throw e;
						console.log(`retry install ${name}: ${String(e).split("\n")[0]}`);
						for (const pg of context.pages()) if (pg.url().includes("/ask.html")) await pg.close().catch(() => {});
					} finally {
						await page.close().catch(() => {});
					}
				}
				installed.push(s.id);
			}
			writeFileSync(join(dir, "installed.json"), JSON.stringify(installed));
		}
		for (const p of context.pages()) if (!p.url().startsWith("about:")) await p.close().catch(() => {});
		await store.attach(context, {record: false});
		return {context, extId, browserPid, installed: JSON.parse(readFileSync(join(dir, "installed.json"), "utf8"))};
	} catch (error) {
		await context.close().catch(() => {});
		throw error;
	}
}

/** Tampermonkey の URL から、どのスクリプトか(または Tampermonkey 自身か)を決める */
function classifier(extId: string, urlById = new Map<string, string>()) {
	return (url: string | undefined, scriptId?: string): string | null => {
		url ||= urlById.get(scriptId as string) ?? "";
		if (!url) return null;
		if (url.startsWith(`chrome-extension://${extId}/userscript.html`)) {
			const name = decodeURIComponent(new URL(url).searchParams.get("name") ?? "");
			return `us:${scriptIdByTmName.get(name) ?? name}`;
		}
		if (url.startsWith(`chrome-extension://${extId}/`)) return "tampermonkey";
		return "page";
	};
}

const isToolkit = (url: string | undefined) => {
	const text = url ?? "";
	return text.includes("userscript.html") && text.includes("name=CP-Toolkit");
};

function aggregateCpu(profile: CpuProfile, extId: string) {
	const classify = classifier(extId);
	const byId = new Map(profile.nodes.map((n) => [n.id, n]));
	const parent = new Map<number, number>();
	for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
	const byBucket: Record<string, number> = {};
	const toolkitStacks: Record<string, number> = {};
	for (let i = 0; i < profile.samples.length; i++) {
		const dt = (profile.timeDeltas[i + 1] ?? 0) / 1000;
		const id = profile.samples[i];
		const node = byId.get(id)!;
		let bucket = classify(node.callFrame.url);
		if (!bucket) {
			// ネイティブ関数(DOM API など)は呼び出し元へ寄せる
			for (let p = parent.get(id); p !== undefined && !bucket; p = parent.get(p)) {
				bucket = classify(byId.get(p)!.callFrame.url);
			}
			bucket ??= node.callFrame.functionName || "(native)";
		}
		byBucket[bucket] = (byBucket[bucket] || 0) + dt;
		if (bucket === "us:CpToolkit") {
			const frames: string[] = [];
			for (let cur: number | undefined = id; cur !== undefined && frames.length < 25; cur = parent.get(cur)) {
				const cf = byId.get(cur)!.callFrame;
				if (isToolkit(cf.url)) frames.push(`${cf.lineNumber + 1}:${cf.columnNumber + 1}`);
			}
			const key = frames.join(" < ");
			toolkitStacks[key] = (toolkitStacks[key] || 0) + dt;
		}
	}
	return {byBucket, toolkitStacks};
}

function aggregateHeap(profile: {head: HeapNode}, extId: string, urlById: Map<string, string>) {
	// ヒーププロファイルでは eval されたスクリプトの URL が空になるので、scriptId から引く
	const classify = classifier(extId, urlById);
	const urlOf = (cf: CallFrame) => cf.url || urlById.get(cf.scriptId) || "";
	const heapByBucket: Record<string, number> = {};
	const heapToolkitStacks: Record<string, number> = {};
	const walk = (node: HeapNode, chain: HeapNode[]): void => {
		const here = [...chain, node];
		if (node.selfSize > 0) {
			let bucket = null;
			for (let i = here.length - 1; i >= 0 && !bucket; i--) bucket = classify(here[i].callFrame.url, here[i].callFrame.scriptId);
			bucket ??= node.callFrame.functionName || "(native)";
			heapByBucket[bucket] = (heapByBucket[bucket] || 0) + node.selfSize;
			if (bucket === "us:CpToolkit") {
				const key = here.filter((n) => isToolkit(urlOf(n.callFrame))).reverse().slice(0, 25)
					.map((n) => `${n.callFrame.lineNumber + 1}:${n.callFrame.columnNumber + 1}`).join(" < ");
				heapToolkitStacks[key] = (heapToolkitStacks[key] || 0) + node.selfSize;
			}
		}
		for (const c of node.children ?? []) walk(c, here);
	};
	walk(profile.head, []);
	return {heapByBucket, heapToolkitStacks};
}

/** 計測のあとで Debugger を有効にし、このページで実際に読み込まれた UserScript を集める。
 * CP Toolkit は、Tampermonkey が前に足した行数(ソースマップとのずれ)も求める */
async function scriptsThatRan(cdp: CDPSession, extId: string, anchor: Anchor | null) {
	const parsed: Array<{scriptId: string; url: string; startLine: number}> = [];
	const onParsed = (e: {scriptId: string; url: string; startLine: number}) => parsed.push(e);
	cdp.on("Debugger.scriptParsed", onParsed);
	await cdp.send("Debugger.enable");
	await new Promise((r) => setTimeout(r, 300));
	cdp.off("Debugger.scriptParsed", onParsed);
	const classify = classifier(extId);
	const urlById = new Map(parsed.map((e) => [e.scriptId, e.url]));
	const ran = new Set<string>();
	let toolkitLineOffset: number | null = null;
	for (const e of parsed) {
		const b = classify(e.url);
		if (!b?.startsWith("us:")) continue;
		ran.add(b.slice(3));
		if (analysisBuild && isToolkit(e.url) && toolkitLineOffset === null) {
			const {scriptSource} = await cdp.send("Debugger.getScriptSource", {scriptId: e.scriptId});
			const lines = scriptSource.split("\n");
			const at = lines.findIndex((l) => l === (anchor as Anchor).text);
			if (at >= 0) toolkitLineOffset = at - (anchor as Anchor).line + e.startLine;
		}
	}
	await cdp.send("Debugger.disable");
	return {ran: [...ran].sort(), toolkitLineOffset, urlById};
}

// ソースマップの行と Tampermonkey 上の行の対応を取る目印(ソースマップ側の行は 0 始まり)
// 目印は、ヘッダーより後ろにあってファイルの中で1回だけ出てくる長めの行。版が変わっても選び直せる
interface Anchor {
	line: number;
	text: string;
}

function toolkitAnchor(file: string): Anchor {
	const source = readFileSync(file, "utf8").split("\n");
	const counts = new Map<string, number>();
	for (const l of source) counts.set(l, (counts.get(l) || 0) + 1);
	const headerEnd = source.findIndex((l) => l.includes("==/UserScript=="));
	const line = source.findIndex((l, i) => i > headerEnd + 50 && l.trim().length > 40 && counts.get(l) === 1);
	if (line < 0) throw new Error("CP Toolkit の解析用ビルドに、ソースマップの位置合わせの目印になる行がありません: " + file);
	return {line, text: source[line]};
}

const DEFAULT_ANCHOR: Anchor | null = analysisBuild ? toolkitAnchor(join(toolkitDir(), "CpToolkit.analysis.user.js")) : null;
// 版の違う CP Toolkit を同じ回で測る条件は、その版の目印を使う
const ANCHORS: Record<string, Anchor> = Object.fromEntries(Object.entries(conditions).filter(([, c]) => c.toolkitFile)
	.map(([id, c]) => [id, toolkitAnchor(c.toolkitFile as string)]));

async function runOnce(env: Env, cond: string, pageKey: string, iteration: number, mode: string, throttle: number, idleMs: number): Promise<TmRow> {
	const SETTLE = throttle > 1 ? 6000 : 3000;
	const requiredFailures = store.requiredFailures;
	const page = await env.context.newPage();
	try {
		if (mode === "perf") await page.addInitScript(LONGTASK_JS);
		const cdp = await env.context.newCDPSession(page);
		await cdp.send("Network.clearBrowserCache");
		await cdp.send("Performance.enable");
		if (throttle > 1) await cdp.send("Emulation.setCPUThrottlingRate", {rate: throttle});
		if (mode === "cpu") {
			await cdp.send("Profiler.enable");
			await cdp.send("Profiler.setSamplingInterval", {interval: 100});
			await cdp.send("Profiler.start");
		}
		if (mode === "memory") {
			await cdp.send("HeapProfiler.enable");
			await cdp.send("HeapProfiler.startSampling", {samplingInterval: 1024});
		}
		const procs0 = mode === "perf" || mode === "idle" ? snapshot(env.browserPid) : null;
		const t0 = Date.now();
		const response = await page.goto(PAGES[pageKey], {waitUntil: "load", timeout: 120000});
		if (!response?.ok()) throw new Error("対象ページの再生に失敗しました: " + pageKey);
		const loadWall = Date.now() - t0;
		await page.waitForTimeout(SETTLE);
		const getMetrics = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
		const metrics = await getMetrics();
		const row: TmRow = {mode: `tm-${mode}`, cond, page: pageKey, iteration, throttle, installed: env.installed.length, loadWall, metrics};
		// 読み込みから SETTLE までの、ブラウザ全体のプロセスごとの CPU 時間と、その時点のメモリ
		const procsSettled = procs0 ? snapshot(env.browserPid) : null;
		if (procs0) row.procs = diffSnapshots(procs0, procsSettled);
		if (mode === "cpu") {
			const {profile} = await cdp.send("Profiler.stop");
			Object.assign(row, aggregateCpu(profile as CpuProfile, env.extId));
		}
		if (mode === "memory") {
			// シムの memory モードと同じく、GC を2回かけて残ったものだけを数える。
			// Tampermonkey が UserScript を動かす世界も、ページと同じ JS ヒープに載る
			await cdp.send("HeapProfiler.collectGarbage");
			await cdp.send("HeapProfiler.collectGarbage");
			row.afterGc = await getMetrics();
			row.domCounters = await cdp.send("Memory.getDOMCounters");
			row.heapProfile = (await cdp.send("HeapProfiler.getSamplingProfile")).profile;
			await cdp.send("HeapProfiler.stopSampling");
		}
		if (mode === "idle") {
			let requests = 0;
			let clarResponses = 0;
			const countRequest = (request: PwRequest) => {
				if (request.url().startsWith("https:")) requests++;
			};
			const countClarResponse = (response: PwResponse) => {
				if (response.ok() && new URL(response.url()).pathname.endsWith("/clarifications/count")) clarResponses++;
			};
			page.on("request", countRequest);
			page.on("response", countClarResponse);
			await page.waitForTimeout(idleMs);
			page.off("request", countRequest);
			page.off("response", countClarResponse);
			const after = await getMetrics();
			row.idleMs = idleMs;
			row.idle = Object.fromEntries(Object.keys(after).map((k) => [k, after[k] - (metrics[k] ?? 0)]));
			row.idleProcs = diffSnapshots(procsSettled, snapshot(env.browserPid));
			row.idleRequests = requests;
			row.idleClarResponses = clarResponses;
		}
		if (Object.hasOwn(OFFLINE_CHECKS, pageKey)) {
			row.offline = await page.evaluate((checks: Record<string, {selector: string; text?: string | string[]; value?: string}>) => Object.fromEntries(Object.entries(checks).map(([name, check]) => [
				name, [...document.querySelectorAll<HTMLInputElement>(check.selector)].some((element) =>
					(check.text === undefined || [check.text].flat().some((text) => element.textContent!.includes(text)))
					&& (check.value === undefined || element.value === check.value)),
			])), OFFLINE_CHECKS[pageKey]);
		}
		if (mode === "hover") {
			row.hoverMs = await page.locator(".nav > li.dropdown:not(.pull-right)").first().evaluate((item) => {
				if (item.classList.contains("open")) throw new Error("操作前からメニューが開いています");
				return new Promise<number | null>((resolve) => {
					const started = performance.now();
					const finish = (value: number | null) => {
						observer.disconnect();
						clearTimeout(timeout);
						resolve(value);
					};
					const observer = new MutationObserver(() => {
						if (item.classList.contains("open")) finish(performance.now() - started);
					});
					observer.observe(item, {attributes: true, attributeFilter: ["class"]});
					const timeout = setTimeout(() => finish(null), 250);
					item.dispatchEvent(new MouseEvent("mouseenter"));
				});
			}, undefined, {timeout: 2000});
		}
		if (mode === "paste") {
			row.pasteMs = await page.locator("#plain-textarea").evaluate((editor: HTMLTextAreaElement) => {
				const source = "package benchmark;\npublic class Solution { public static void main(String[] args) {} }\n";
				const data = new DataTransfer();
				data.setData("text/plain", source);
				editor.focus();
				return new Promise<number | null>((resolve) => {
					const started = performance.now();
					const inspect = () => {
						if (editor.value.includes("class Main") && !editor.value.includes("package benchmark;")) {
							clearTimeout(timeout);
							editor.removeEventListener("input", inspect);
							resolve(performance.now() - started);
						}
					};
					const timeout = setTimeout(() => {
						editor.removeEventListener("input", inspect);
						resolve(null);
					}, 600);
					editor.addEventListener("input", inspect);
					editor.dispatchEvent(new ClipboardEvent("paste", {clipboardData: data, bubbles: true, cancelable: true}));
					editor.value = source;
					editor.dispatchEvent(new InputEvent("input", {bubbles: true, inputType: "insertFromPaste"}));
				});
			});
		}
		row.page_ = await page.evaluate(() => {
			const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
			return {longtasks: window.__lt, dcl: nav?.domContentLoadedEventEnd, load: nav?.loadEventEnd, nodes: document.getElementsByTagName("*").length, marker: document.documentElement.dataset.cpToolkit ?? null};
		});
		const {urlById, ...ranInfo} = await scriptsThatRan(cdp, env.extId, ANCHORS[cond] ?? DEFAULT_ANCHOR);
		Object.assign(row, ranInfo);
		// CP Toolkit の時間やメモリは、ソースマップとのずれが分からないと機能へ割り振れない。ずれ 0 と見なして進めると
		// 誤った内訳になるので、ここで止める
		if (analysisBuild && (row.ran as string[]).includes("CpToolkit") && row.toolkitLineOffset === null && (mode === "cpu" || mode === "memory")) {
			throw new FatalError(`${cond} ${pageKey}: CP Toolkit とソースマップの位置合わせに失敗しました(目印の行が見つかりません)。harness/tm-measure.ts の toolkitAnchor を確かめてください`);
		}
		if (row.heapProfile) {
			Object.assign(row, aggregateHeap(row.heapProfile, env.extId, urlById));
			delete row.heapProfile;
		}
		if (store.requiredFailures !== requiredFailures) throw new Error("必須の HTTP 応答を録画から再生できません");
		return row;
	} finally {
		await page.close().catch(() => {});
	}
}

const mainConds = args.conds.split(",");
const extraConds = args["extra-conds"].split(",").filter(Boolean);
const extraModes = new Set(args["extra-modes"].split(","));
const envs: Record<string, Env> = {};
try {
	for (const c of new Set(savedPlan ? PLAN.flatMap((step) => step.conds as string[]) : [...mainConds, ...extraConds])) envs[c] = await launch(c);
	const condKeys = Object.keys(envs);
	console.log("installed:", Object.fromEntries(condKeys.map((c) => [c, envs[c].installed.length])));
	mkdirSync(dirname(args.out), {recursive: true});
	for (const step of PLAN) {
		const {mode, n, throttle} = step;
		const pageKeys = step.pages ?? (mode === "idle" ? args["idle-pages"] : args.pages).split(",");
		const out = `${args.out}-${mode}-x${throttle}.jsonl`;
		const key = (cond: string, page: string, iteration: number) => trialKey({cond, page, iteration});
		const measured = new Set<string>();
		if (args.resume && existsSync(out)) {
			// 失敗した回と、書きかけで壊れた行は捨てて、測り直す
			const kept: string[] = [];
			for (const line of readFileSync(out, "utf8").split("\n")) {
				let row: TrialRow;
				try {
					row = JSON.parse(line);
				} catch {
					continue;
				}
				if (row.failed || !isValidTrial(row, step, conditions[row.cond])) continue;
				kept.push(line);
				measured.add(key(row.cond, row.page, row.iteration));
			}
			writeFileSync(out, kept.map((l) => `${l}\n`).join(""));
			console.log(`[tm-${mode} x${throttle}] 測り済みの ${measured.size} 回を飛ばします`);
		}
		let done = 0;
		const conds = step.conds ?? (extraModes.has(mode) ? condKeys : mainConds);
		const total = n * pageKeys.length * conds.length;
		// 1巡ごとに、ページの順番と、ページの中での条件の順番を無作為にする。時間による偏り(ブラウザの温まり方、
		// マシンの負荷の変化)が特定の条件に寄らないようにするため
		for (let i = 0; i < n; i++) {
			for (const pageKey of shuffle(pageKeys)) {
				for (const cond of shuffle(conds)) {
					if (measured.has(key(cond, pageKey, i))) {
						done++;
						continue;
					}
					let row: TrialRow;
					try {
						row = await runOnce(envs[cond], cond, pageKey, i, mode, throttle, step.idleMs ?? Number(args.idle));
						if (!isValidTrial(row, step, conditions[cond])) row.failed = "スクリプトの読み込みまたは想定した画面の変化を確認できません";
					} catch (e) {
						if (e instanceof FatalError) {
							throw e;
						}
						row = {mode: `tm-${mode}`, cond, page: pageKey, iteration: i, throttle, failed: String(e).slice(0, 400)};
					}
					appendFileSync(out, `${JSON.stringify(row)}\n`);
					if (++done % 20 === 0 || row.failed) console.log(`[tm-${mode} x${throttle}] ${done}/${total} ${pageKey} ${cond} ran=${row.ran?.length ?? "-"} ${row.failed ?? ""}`);
				}
			}
		}
		console.log(`done ${mode} x${throttle}`);
	}
} finally {
	await Promise.allSettled(Object.values(envs).map(({context}) => context.close()));
	server.close();
}
if (store.misses.size) {
	console.error("録画に無い要求:", JSON.stringify([...store.misses.entries()]));
}
