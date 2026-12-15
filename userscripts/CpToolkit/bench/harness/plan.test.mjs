import assert from "node:assert/strict";
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {test} from "node:test";
import {makePlan, missingTrials} from "./plan.mjs";
import {diffSnapshots} from "./proc.mjs";
import {hasCompleteTrace, readValidatedRun, writeSummary} from "./result.mjs";
import {readSuite, standardSuite, validateCoverage} from "./equivalent.mjs";
import {FixtureStore, readOnlyRequest} from "./fixtures.mjs";
import {isOfflineUrl, offlineResponse, OFFLINE_PAGES, validOfflineRow} from "./offline.mjs";
import {matchesUrl} from "./userscript.mjs";
import {summarizeDom} from "./attribution.mjs";

test("短い確認と前後比較の条件を絞る", () => {
	assert.deepEqual(makePlan("quick")[0].conds, ["A", "C_default"]);
	assert.deepEqual(makePlan("regression", ["horizon"], 2)[0], {
		mode: "cpu", n: 2, throttle: 1, pages: ["horizon"], conds: ["A", "C_before", "C_default"],
	});
	assert.equal(makePlan("publication")[0].pages.length, 9);
	assert.throws(() => makePlan("quick", ["invalid"]), /ページ/);
});

test("前後比較は同じ巡の CPU 記録から指標別に差と区間を求め、欠測のある指標だけを合計から外す", () => {
	const root = mkdtempSync(join(tmpdir(), "cpt-bench-regression-"));
	try {
		const steps = makePlan("regression", ["top", "task"], 2);
		const conditions = Object.fromEntries(steps[0].conds.map((cond) => [cond, {label: cond}]));
		const groups = steps.map((step) => ({step, rows: step.pages.flatMap((page, index) =>
			step.conds.flatMap((cond, version) => [0, 1].map((iteration) => {
				const delta = version * (index + 1);
				const base = 10 * iteration;
				return {page, cond, iteration,
					byBucket: {page: base, "(idle)": 50, tampermonkey: base + delta,
						...(cond !== "A" && {"us:CpToolkit": 2 * delta})},
					metrics: {V8CompileDuration: (base + 3 * delta) / 1000, LayoutDuration: delta / 1000, RecalcStyleDuration: 0.002},
					afterGc: {JSHeapUsedSize: delta * 1048576},
				};
			}))),
		}));
		const summarize = () => {
			writeSummary(root, {profile: "regression", ref: "new", before: "old", trials: 24}, conditions, groups);
			return JSON.parse(readFileSync(join(root, "totals.json"), "utf8"));
		};
		const expected = {cpu: 9, "v8-compile": 9, "manager-cpu": 3, "toolkit-cpu": 6, layout: 3, memory: 3};
		const totals = summarize();
		assert.deepEqual(totals.map(({mode}) => mode), Object.keys(expected));
		for (const {mode, differences} of totals) {
			const value = expected[mode];
			assert.deepEqual(differences, [{compared: "C_default", reference: "C_before", value, low: value, high: value}]);
		}
		const markdown = readFileSync(join(root, "SUMMARY.md"), "utf8");
		assert.ok(markdown.includes("| toolkit-cpu | 6.00 | 6.00〜6.00 |"));
		assert.ok(markdown.includes("| top | toolkit-cpu | A | 0.00 |"));

		groups[0].rows[0].metrics.V8CompileDuration = null;
		delete groups[0].rows[1].metrics.LayoutDuration;
		assert.deepEqual(summarize().map(({mode}) => mode), ["cpu", "manager-cpu", "toolkit-cpu", "memory"]);
		const summary = JSON.parse(readFileSync(join(root, "summary.json"), "utf8"));
		assert.deepEqual(summary.filter(({observations}) => observations < 2).map(({mode, median}) => [mode, median]),
			[["v8-compile", 10], ["layout", 2]]);
	} finally {
		rmSync(root, {recursive: true, force: true});
	}
});

test("個別構成の集計は処理時間を分け、未完了の読み込みを欠測にする", () => {
	const root = mkdtempSync(join(tmpdir(), "cpt-bench-summary-"));
	try {
		const step = makePlan("equivalent", ["task"], 1)[0];
		const rows = step.conds.map((cond) => ({cond, page: "task",
			byBucket: {page: 12, "(idle)": 190, tampermonkey: 5, "us:test": 3},
			metrics: {LayoutDuration: 0.002, RecalcStyleDuration: 0.003},
			page_: {load: cond === "A" ? 0 : cond === "C_all" ? 23 : 27},
		}));
		const labels = ["スクリプトなし", "個別スクリプト", "CP Toolkit"];
		const conditions = Object.fromEntries(step.conds.map((cond, index) => [cond, {label: labels[index]}]));
		writeSummary(root, {profile: "equivalent", ref: "test", trials: 3}, conditions, [{step, rows}]);
		const summary = JSON.parse(readFileSync(join(root, "summary.json"), "utf8"));
		const values = (mode) => summary.filter((row) => row.mode === mode).map((row) => row.median);
		assert.deepEqual(values("cpu"), [20, 20, 20]);
		assert.deepEqual(values("userscript-cpu"), [8, 8, 8]);
		assert.deepEqual(values("load"), [null, 27, 23]);
		assert.deepEqual(values("layout"), [5, 5, 5]);
		const markdown = readFileSync(join(root, "SUMMARY.md"), "utf8");
		assert.ok(markdown.includes("| ページ | " + labels.join(" | ") + " |"));
		assert.ok(markdown.includes("| ABC400 C | — | 27.00 | **23.00** |"));
		assert.ok(markdown.includes("| ABC400 C | 20.00 | 20.00 | 20.00 |"));
	} finally {
		rmSync(root, {recursive: true, force: true});
	}
});

test("個別スクリプトとの比較は3条件で公開ページと操作を計画する", () => {
	const plan = makePlan("equivalent", undefined, 3);
	assert.deepEqual(plan.map(({mode}) => mode), ["cpu", "memory", "hover", "idle"]);
	assert.ok(plan.every(({conds}) => conds.join(",") === "A,B_independent,C_all"));
	assert.equal(plan[0].pages.length, 10);
	assert.ok(plan[0].pages.includes("tessoku-exact"));
	assert.equal(plan.at(-1).idleMs, 65000);
	assert.deepEqual(makePlan("equivalent", ["top"], 2).map(({mode}) => mode), ["cpu", "memory"]);
	const {suite} = readSuite(standardSuite);
	assert.equal(Object.values(suite.features).filter(({status}) => status !== "internal").length, 33);
	assert.throws(() => validateCoverage(suite, ["future-feature"]), /future-feature/);
});

test("詳細比較は3条件を従来の試行回数と指標で計測し、指定すると前の版を足す", () => {
	const plan = makePlan("equivalent-full");
	assert.deepEqual(plan.map(({mode, throttle}) => [mode, throttle]), [["cpu", 1], ["memory", 1], ["perf", 1], ["perf", 4], ["idle", 1]]);
	assert.ok(plan.every(({conds, n}) => n === 20 && conds.join(",") === "A,B_independent,C_all"));
	assert.equal(plan[0].pages.length, 9);
	assert.ok(plan[0].pages.includes("contests-exact"));
	assert.equal(plan.at(-1).pages.length, 4);
	const total = (steps) => steps.reduce((sum, {pages, conds, n}) => sum + pages.length * conds.length * n, 0);
	assert.equal(total(plan), 2400);
	const compared = makePlan("equivalent-full", undefined, undefined, {before: true});
	assert.ok(compared.every(({conds}) => conds.join(",") === "A,B_independent,C_before,C_all"));
	assert.equal(total(compared), 3200);
	assert.throws(() => makePlan("equivalent-full", ["offline-active"]), /ページ/);
});

test("詳細比較は CPU 等倍と4倍低速を分け、ブラウザ全体の欠測を保持する", () => {
	const root = mkdtempSync(join(tmpdir(), "cpt-bench-detailed-"));
	try {
		const steps = makePlan("equivalent-full", ["top"], 2, {before: true}).filter(({mode}) => mode === "perf");
		const groups = steps.map((step) => ({
			step,
			rows: step.conds.flatMap((cond) => [0, 1].map((iteration) => ({
				page: "top", cond, iteration, metrics: {TaskDuration: step.throttle / 100, LayoutDuration: 0.01, RecalcStyleDuration: 0.005},
				procs: {renderer: {cpu_ms: cond === "A" ? null : 10, uss_kb: 1024}},
			}))),
		}));
		const conditions = Object.fromEntries(steps[0].conds.map((cond) => [cond, {label: cond}]));
		const summary = writeSummary(root, {profile: "equivalent-full", ref: "test", before: "old", trials: 16}, conditions, groups);
		assert.deepEqual(summary.filter(({mode, cond}) => mode === "page-task" && cond === "A").map(({median}) => median), [10, 40]);
		const browser = summary.filter(({mode}) => mode === "browser-cpu");
		assert.deepEqual(browser.map(({median}) => median), [null, 10, 10, 10]);
		assert.deepEqual(browser.map(({observations}) => observations), [0, 2, 2, 2]);
		const totals = JSON.parse(readFileSync(join(root, "totals.json"), "utf8"));
		assert.deepEqual(totals.find(({mode}) => mode === "browser-private-memory").differences
			.map(({compared, reference}) => compared + "/" + reference), ["B_independent/A", "C_all/A", "C_all/B_independent", "C_all/C_before"]);
		assert.ok(!totals.some(({mode}) => mode === "browser-cpu"));
		const markdown = readFileSync(join(root, "SUMMARY.md"), "utf8");
		assert.ok(markdown.indexOf("## ブラウザ全体の専有メモリ") < markdown.indexOf("## ページのメインスレッド"));
		assert.ok(markdown.includes("[19/20回] は、その指標の有効値"));
		assert.ok(markdown.includes("前の版のコミット `old`"));
		assert.ok(markdown.includes("- C_all − C_before は "));
	} finally {
		rmSync(root, {recursive: true, force: true});
	}
});

test("オフラインの試行は架空のページに固定し、未再現の機能を検出する", () => {
	const page = "offline-active";
	const url = OFFLINE_PAGES[page];
	assert.equal(isOfflineUrl(url), true);
	assert.equal(isOfflineUrl(url + "-other"), false);
	assert.equal(offlineResponse(url + "/submit"), null);
	assert.equal(offlineResponse(url + "/clarifications/count?t=2026-01-01+00%3A00%3A00%2B0000").body, "1");
	assert.match(offlineResponse(url).body, /id="clar-badge"/);
	assert.equal(makePlan("equivalent", [page]).at(-1).idleMs, 65000);
	assert.throws(() => makePlan("publication", [page]), /ページ/);
	const condition = {features: ["contest-calendar", "first-task-button"]};
	const row = {page, cond: "C_all", offline: {calendar: true, firstTask: true}};
	assert.equal(validOfflineRow(row, "cpu", condition), true);
	assert.equal(validOfflineRow({...row, idleClarResponses: 0}, "idle", condition), false);
	assert.equal(validOfflineRow({...row, idleClarResponses: 1}, "idle", condition), true);
	const task = {page: "offline-task", cond: "C_all",
		offline: {reservation: true, languageButtons: true, sourceComments: false, easyTest: true}};
	assert.equal(validOfflineRow(task, "cpu", {features: ["submission-timer", "source-comments"]}), false);
	assert.equal(validOfflineRow(task, "cpu", {features: ["submission-timer", "easy-test"]}), true);
});

test("個別スクリプトで機能が動かなかった試行は欠測として明示する", () => {
	const root = mkdtempSync(join(tmpdir(), "cpt-bench-unconfirmed-"));
	try {
		const step = {mode: "memory", n: 2, throttle: 1, pages: ["offline-virtual"], conds: ["A", "B_independent", "C_all"]};
		const rows = step.conds.flatMap((cond) => [0, 1].map((iteration) => ({
			page: "offline-virtual", cond, iteration, afterGc: {JSHeapUsedSize: 1048576},
			offline: {timer: cond === "C_all" || (cond === "B_independent" && iteration === 0)},
		})));
		const conditions = {A: {label: "なし"}, B_independent: {label: "個別", features: ["virtual-timer"]},
			C_all: {label: "統合", features: ["virtual-timer"]}};
		const summary = writeSummary(root, {profile: "equivalent", ref: "test", trials: 6}, conditions, [{step, rows}]);
		assert.deepEqual(summary.map(({observations}) => observations), [2, 1, 2]);
		const markdown = readFileSync(join(root, "SUMMARY.md"), "utf8");
		assert.ok(markdown.includes("- offline-virtual / 個別 の 1 試行（virtual-timer）。"));
		assert.ok(markdown.includes("[1/2回]"));
	} finally {
		rmSync(root, {recursive: true, force: true});
	}
});

test("正規表現の @include と @exclude を Tampermonkey と同じように判定する", () => {
	const script = (include, exclude = []) => ({match: [], include, exclude});
	const url = "https://atcoder.jp/?lang=ja#top";
	assert.equal(matchesUrl(script(["/^HTTPS:\\/\\/ATCODER\\.JP\\//"]), url), true);
	assert.equal(matchesUrl(script(["/coder\\.jp\\/\\?la/"]), url), true);
	assert.equal(matchesUrl(script(["/#top/"]), url), false);
	assert.equal(matchesUrl(script(["/atcoder/i"]), url), false);
	assert.equal(matchesUrl(script(["https://atcoder.jp/*"], ["/^https://atcoder\\.jp/[^#?]*\\?LANG/"]), url), false);
	assert.equal(matchesUrl({match: ["https://atcoder.jp/*"], include: [], exclude: []}, url), true);
});

test("拡張のプロセスを採取できない試行は0ではなく欠測にする", () => {
	const root = mkdtempSync(join(tmpdir(), "cpt-bench-extension-"));
	try {
		const step = {mode: "perf", n: 1, throttle: 1, pages: ["top"], conds: ["A"]};
		const rows = [{page: "top", cond: "A", iteration: 0, metrics: {}, procs: {renderer: {cpu_ms: 5, uss_kb: 2048}}}];
		const summary = writeSummary(root, {profile: "equivalent-full", ref: "test", trials: 1}, {A: {label: "なし"}}, [{step, rows}]);
		const median = (name) => summary.find(({mode}) => mode === name).median;
		assert.equal(median("extension-cpu"), null);
		assert.equal(median("extension-private-memory"), null);
		assert.equal(median("browser-private-memory"), 2);
	} finally {
		rmSync(root, {recursive: true, force: true});
	}
});

test("DOM の操作と書き換えを機能ごとに残す", () => {
	const trace = {callers: ["CpToolkit/main:1:1", "Other/main:2:2"], calls: [], forced: [],
		ops: [["1|0|write:append", 3], ["1|0|read:textContent", 1], ["2|1|write:className", 2]]};
	assert.deepEqual(summarizeDom(trace, () => "top-links").byOwner,
		{"top-links": {operations: 4, writes: 3}, Other: {operations: 2, writes: 2}});
});

test("GM 経由でも録画中の POST を外部へ転送しない", async () => {
	const handlers = [];
	const context = {
		route: async (_url, handle) => handlers.push(handle),
		routeWebSocket: async () => {},
		request: {fetch: async () => assert.fail("POST を転送しました")},
	};
	await FixtureStore.prototype.attach.call({}, context, {record: true});
	let aborted = false;
	await handlers[0]({
		request: () => ({url: () => "https://gmxhr.invalid/?u=https%3A%2F%2Fatcoder.jp%2Fcontests%2Fabc239%2Fsubmit", method: () => "POST"}),
		abort: () => { aborted = true; },
	});
	assert.equal(aborted, true);
});

test("録画と再生から提出・認証・更新リクエストを遮断する", () => {
	assert.equal(readOnlyRequest("GET", "https://atcoder.jp/contests/abc239/tasks/abc239_a"), true);
	assert.equal(readOnlyRequest("HEAD", "https://atcoder.jp/contests/abc239/submissions"), true);
	assert.equal(readOnlyRequest("GET", "https://atcoder.jp/contests/abc239/submit?lang=ja"), false);
	assert.equal(readOnlyRequest("GET", "https://atcoder.jp/contests/abc239/%73ubmit"), false);
	assert.equal(readOnlyRequest("GET", "https://atcoder.jp/login"), false);
	assert.equal(readOnlyRequest("GET", "https://me:secret@atcoder.jp/"), false);
	for (const method of ["POST", "PUT", "PATCH", "DELETE", "OPTIONS"]) {
		assert.equal(readOnlyRequest(method, "https://atcoder.jp/contests/abc239/custom_test"), false);
	}
});

test("空・欠落・失敗・重複した試行を検出する", () => {
	const step = makePlan("quick")[0];
	const a = {cond: "A", page: "task", iteration: 0};
	const b = {...a, cond: "C_default"};
	assert.equal(missingTrials(step, []).length, 2);
	assert.deepEqual(missingTrials(step, [a, {...b, failed: "timeout"}]), ["C_default/task/0"]);
	assert.deepEqual(missingTrials(step, [a, b]), []);
	assert.throws(() => missingTrials(step, [a, a, b]), /重複/);
});

test("CP Toolkit のマーカーが無い試行と欠落したファイルを集計しない", () => {
	const root = mkdtempSync(join(tmpdir(), "cpt-bench-test-"));
	try {
		const identity = {steps: [makePlan("quick")[0]]};
		const conditions = {A: {scripts: []}, C_default: {scripts: [{id: "CpToolkit", version: "3.4.0", match: ["https://atcoder.jp/*"], include: [], exclude: []}]}};
		const file = join(root, "tm-cpu-x1.jsonl");
		const a = {mode: "tm-cpu", page: "task", cond: "A", iteration: 0, throttle: 1, byBucket: {}, ran: []};
		const b = {...a, cond: "C_default", ran: ["CpToolkit"]};
		assert.throws(() => readValidatedRun(root, identity, conditions), /未完了/);
		const write = (row) => writeFileSync(file, [a, row].map((r) => JSON.stringify(r)).join("\n"));
		write(b);
		assert.throws(() => readValidatedRun(root, identity, conditions), /C_default/);
		write({...b, page_: {marker: "3.4.0"}});
		assert.equal(readValidatedRun(root, identity, conditions)[0].rows.length, 2);
	} finally {
		rmSync(root, {recursive: true, force: true});
	}
});

test("終了したプロセス分と採取不能を欠測にする", () => {
	const renderer = {pid: 1, start: 10, kind: "renderer", ticks: 100, uss: 20};
	const gpu = {pid: 2, start: 5, kind: "gpu", ticks: 20, uss: 10};
	assert.equal(diffSnapshots(null, [], 100), null);
	const result = diffSnapshots([renderer, gpu], [{...renderer, ticks: 110, uss: null}], 100);
	assert.equal(result.renderer.cpu_ms, 100);
	assert.equal(result.renderer.uss_kb, null);
	assert.equal(result.gpu.cpu_ms, null);
});

test("途中まで書いた DOM 計測は再実行の対象になる", () => {
	const root = mkdtempSync(join(tmpdir(), "cpt-trace-test-"));
	try {
		const path = join(root, "trace.jsonl");
		const identity = {steps: [{pages: ["task"], conds: ["A", "C_default"]}]};
		const row = {cond: "A", page: "task", iteration: 0, page_: {trace: {}}};
		assert.equal(hasCompleteTrace(path, identity), false);
		writeFileSync(path, JSON.stringify(row) + "\n{");
		assert.equal(hasCompleteTrace(path, identity), false);
		writeFileSync(path, JSON.stringify(row));
		assert.equal(hasCompleteTrace(path, identity), false);
		writeFileSync(path, [row, {...row, cond: "C_default"}].map((value) => JSON.stringify(value)).join("\n"));
		assert.equal(hasCompleteTrace(path, identity), true);
	} finally {
		rmSync(root, {recursive: true, force: true});
	}
});
