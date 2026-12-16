// ログインや提出をせずに、ページの動作条件を再現する架空のフィクスチャ。
import {readFileSync} from "node:fs";
import {join} from "node:path";
import type {Condition, Metrics, TrialRow} from "./types.ts";

const contest = "https://atcoder.jp/contests/abc999999";
const paiza = "https://paiza.jp/cptoolkit-benchmark";
const start = "2026-01-01T00:00:00Z";
const since = "2026-01-01 00:00:00+0000";
export const OFFLINE_PAGES: Record<string, string> = {
	"offline-active": contest,
	"offline-standings": contest + "/standings",
	"offline-submissions": contest + "/submissions/me?f.Status=AC",
	"offline-detail": contest + "/submissions/100",
	"offline-task": contest + "/tasks/abc999999_a",
	"offline-task-list": contest + "/tasks",
	"offline-virtual": contest + "/virtual",
	"offline-paiza": paiza,
};

export const offlineLibrary = {
	id: "atcoder-jquery",
	url: "https://img.atcoder.jp/public/ae460c3c4733cee05a1d471777e685bf270ac0bb/js/lib/jquery-1.9.1.min.js",
	sha256: "f76e9ad77bc5d73afc3d4208a860b9447a6e6a41fcfd8336a0ed30dd35252e82",
};

const begin = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>CP Toolkit benchmark</title>
	<script src="${contest}/jquery.js"></script>
	<script>
		var userScreenName = "bench-guest-fixture";
		var contestScreenName = "abc999999";
		var startTime = new Date("${start}");
		var endTime = new Date("2026-01-01T02:00:00Z");
		var clockStart = Date.now() - Date.parse("2026-01-01T00:20:00Z");
		var Cookies = {getJSON: () => undefined};
		function getServerTime() { return new Date(Date.now() - clockStart); }
		function moment() { return getServerTime(); }
	</script></head><body>
	<nav id="navbar-collapse"><ul class="nav navbar-right"><li><a href="#">Fixture (Contestant)</a></li></ul></nav>
	<a class="contest-title" href="${contest}">Fixture ABC</a><small class="contest-duration">
		<a href="#?iso=20260101T0000">00:00</a> – <a href="#?iso=20260101T0200">02:00</a></small>
	<div id="contest-nav-tabs"><ul class="nav"><li><a href="${contest}">トップ</a></li>
		<li><a href="${contest}/tasks">問題</a></li><li><a href="${contest}/editorial">解説</a></li></ul></div>
	<div id="main-container">`;
const end = "</div></body></html>";
const cell = (score: number, time: string) => `<td class="standings-result"><p>${score}</p><p>${time}</p></td>`;
const rows = `<tr>${cell(300, "10:00")}${cell(100, "5:00")}${cell(200, "1:30")}</tr>`;
const pages = new Map([
	[OFFLINE_PAGES["offline-active"], `<span id="clar-badge"></span><div id="modal-contest-start"><div class="modal-footer"></div></div>`],
	[OFFLINE_PAGES["offline-standings"], `<table><tbody id="standings-tbody"></tbody></table>
		<script>setTimeout(() => document.querySelector("#standings-tbody").innerHTML = ${JSON.stringify(rows)}, 1000);</script>`],
	[OFFLINE_PAGES["offline-submissions"], `<div class="row"><div></div><div><ul>
		<li><a href="${contest}/submissions">すべての提出</a></li>
		<li><a href="${contest}/submissions/me">自分の提出</a></li></ul></div></div>
		<div class="table-responsive"><table><tbody><tr><td>1</td><td>A</td>
		<td><span class="label">WJ</span></td><td><a href="${contest}/submissions/100">詳細</a></td></tr></tbody></table></div>`],
	[OFFLINE_PAGES["offline-detail"], `<table></table><table></table><table></table><table></table>
		<table><tbody><tr><td>01</td><td>AC</td><td>10 ms</td><td>100 KiB</td></tr>
		<tr><td>02</td><td>AC</td><td>30 ms</td><td>300 KiB</td></tr></tbody></table>`],
	[OFFLINE_PAGES["offline-task"], `<div id="task-statement"><section><h3>問題文</h3><p><code>42</code></p></section>
		<div class="io-style"><section><h3>入力例 1</h3><pre>1</pre><h3>出力例 1</h3><pre>2</pre></section></div></div>
		<div class="form-code-submit"><div id="select-lang"><select class="current"><option value="1">Java 24</option>
		<option value="2">Python 3</option></select></div><div class="editor-buttons"></div>
		<textarea id="plain-textarea"></textarea><div><button type="button" id="submit">提出</button></div></div>`],
	[OFFLINE_PAGES["offline-task-list"], `<div id="main-div" class="row"><div></div>
		<div><div class="panel panel-default table-responsive"><table>
		<thead><tr><th>問題</th><th>タイトル</th><th>制限</th></tr></thead><tbody><tr>
		<td><a href="${OFFLINE_PAGES["offline-task"]}">A</a></td>
		<td><a href="${OFFLINE_PAGES["offline-task"]}">Fixture</a></td><td>2 sec</td></tr></tbody></table></div></div></div>`],
	[OFFLINE_PAGES["offline-virtual"], `<p id="fixed-server-timer">Site timer</p>
		<time class="fixtime-second">${new Date(Date.now() - 600000).toISOString()}</time><script>clockStart = 0;</script>`],
	[contest + "/score", `<div id="main-div"><table><tbody><tr>
		<td><a href="${OFFLINE_PAGES["offline-task"]}">A</a></td><td>Fixture</td><td>100</td><td>00:01</td>
		</tr></tbody></table></div>`],
	[contest + "/submissions/me?page=1", `<div class="table-responsive"><table><tbody><tr>
		<td><a href="${OFFLINE_PAGES["offline-task"]}">A</a></td><td><span class="label">AC</span></td>
		</tr></tbody></table></div>`],
	[contest + "/editorial", "<ul><li>Fixture editorial</li></ul>"],
]);

export function isOfflineUrl(url: string): boolean {
	return url === contest || url.startsWith(contest + "/") || url.startsWith(contest + "?")
		|| url === paiza || url.startsWith(paiza + "/");
}

// 架空ページで機能が動いたことを確かめる項目。feature は対応表(suites/equivalent.json)の機能 ID。
interface OfflineCheck {
	feature: string;
	selector: string;
	text?: string | string[];
	value?: string;
}

export const OFFLINE_CHECKS: Record<string, Record<string, OfflineCheck>> = {
	"offline-active": {
		calendar: {feature: "contest-calendar", selector: 'small.contest-duration a[href*="google.com/calendar"]'},
		firstTask: {feature: "first-task-button", selector: ".cp-first-task"},
	},
	"offline-standings": {lap: {feature: "standings-lap", selector: ".standings-result p", text: "(3:30)"}},
	"offline-submissions": {filter: {feature: "submission-query", selector: '#main-container .row li a[href*="f.Status=AC"]'}},
	"offline-detail": {average: {feature: "average-result", selector: "table:last-of-type tbody tr:first-child", text: "20 ms"}},
	"offline-task": {
		reservation: {feature: "submission-timer", selector: "#ac-sub-timer-btn, #submit + button", text: ["提出の予約", "Submission Timer"]},
		languageButtons: {feature: "language-buttons", selector: "#select-lang button .cp-gear, #select-lang button .glyphicon-cog, #atcoder-language-buttons-config"},
		sourceComments: {feature: "source-comments", selector: ".editor-buttons button", text: ["ヘッダー", "Header/Footer", "Template"]},
		easyTest: {feature: "easy-test", selector: ".form-code-submit button, #task-statement button", text: "Test All"},
	},
	"offline-paiza": {language: {feature: "paiza-language", selector: "#language_id", value: "python"}},
	"offline-task-list": {accepted: {feature: "task-status", selector: "tr.cp-task-accepted, tr.success"}},
	"offline-virtual": {timer: {feature: "virtual-timer", selector: ".cp-virtual-timer, #virtual-timer"}},
};

/** その条件が備えるはずの機能のうち、この試行で表示を確認できなかったもの。 */
export function unconfirmedFeatures(row: TrialRow, condition: Condition | undefined): string[] {
	return Object.entries(OFFLINE_CHECKS[row.page] ?? {})
		.filter(([name, {feature}]) => condition?.features?.includes(feature) && row.offline?.[name] !== true)
		.map(([, {feature}]) => feature);
}

/**
 * CP Toolkit は、機能を確認できない試行を無効にする。個別スクリプトは外部の版を固定しているので、
 * 試行は残し、集計で欠測にする。
 */
export function validOfflineRow(row: TrialRow, mode: string, condition: Condition | undefined): boolean {
	const checks = OFFLINE_CHECKS[row.page];
	if (!checks) return true;
	const offline = row.offline;
	if (!offline || Object.keys(checks).some((key) => typeof offline[key] !== "boolean")) return false;
	if (row.cond === "A") return Object.values(offline).every((value) => value === false);
	if (row.cond !== "C_all") return true;
	if (row.page === "offline-active" && mode === "idle" && !((row.idleClarResponses ?? 0) >= 1)) return false;
	return unconfirmedFeatures(row, condition).length === 0;
}

/** SUMMARY.md に、表示を確認できず欠測にした試行を条件とページごとに記載する。 */
export function unconfirmedNotes(groups: Array<{rows: TrialRow[]}>, conditions: Record<string, Condition>, pageNames: Record<string, string>): string[] {
	const missed = new Map<string, {trials: number; features: Set<string>}>();
	for (const row of groups.flatMap(({rows}) => rows)) {
		const features = unconfirmedFeatures(row, conditions[row.cond]);
		if (!features.length) continue;
		const key = (pageNames[row.page] ?? row.page) + " / " + conditions[row.cond].label;
		const entry = missed.get(key) ?? {trials: 0, features: new Set()};
		entry.trials++;
		for (const feature of features) entry.features.add(feature);
		missed.set(key, entry);
	}
	if (!missed.size) return [];
	return ["", "## 機能の表示を確認できなかった試行", "",
		"備えるはずの機能の表示を確認できなかった試行は、すべての指標で欠測にしています。", "",
		...[...missed].map(([key, {trials, features}]) => "- " + key + " の " + trials + " 試行（" + [...features].join("、") + "）。")];
}

export function validActionRow(row: TrialRow, mode: string): boolean {
	if (mode === "hover") return row.cond === "A" ? row.hoverMs === null : Number.isFinite(row.hoverMs);
	if (mode !== "paste") return true;
	if (row.cond === "A") return row.pasteMs === null;
	if (row.cond === "C_all") return Number.isFinite(row.pasteMs);
	return row.pasteMs === null || Number.isFinite(row.pasteMs);
}

export function offlineResponse(url: string, directory: string): {status: number; contentType: string; body: string | Buffer} | null {
	const reply = (body: string | Buffer, type = "text/html; charset=utf-8") => ({status: 200, contentType: type, body});
	if (url === contest + "/jquery.js") {
		return reply(readFileSync(join(directory, offlineLibrary.id + ".user.js")), "application/javascript; charset=utf-8");
	}
	if (url.startsWith(contest + "/clarifications/count?") && new URL(url).searchParams.get("t") === since) {
		return reply("1", "application/json");
	}
	if (url === contest + "/standings/json") return reply('{"StandingsData":[]}', "application/json");
	if (url.startsWith(contest + "/submissions/me/status/json?")) {
		return reply(JSON.stringify({Result: {100: {Html: '<td><span class="label">AC</span></td><td>10 ms</td>'}}, Interval: 0}), "application/json");
	}
	if (url === paiza) return reply(`<!doctype html><html lang="ja"><body>
		<select id="language_id"><option value="">選択</option><option value="python">Python 3</option></select>
		<input id="programming_language_id" type="hidden"></body></html>`);
	const body = pages.get(url);
	return body === undefined ? null : reply(begin + body + end);
}
