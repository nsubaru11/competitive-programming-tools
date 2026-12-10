import {afterEach, describe, expect, test} from "bun:test";
import {createSiteNoticeSource} from "@adapters/notices/index";
import type {SubmissionResult} from "@application/submission/result-source";
import type {SiteNoticeSource} from "@application/submission/site-notice";
import {FakeHttpClient} from "../support/fakes";

const ok = (value: unknown) => ({status: 200, text: JSON.stringify(value)});
/** MutationObserver と、通知の詳しい読み取りが終わるのを待つ。 */
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const stops: (() => void)[] = [];

function watch(source: SiteNoticeSource | null) {
	const results: SubmissionResult[] = [];
	stops.push(source!.watch((result) => void result.then((value) => results.push(value))));
	return results;
}

/** サイトの通知のライブラリと同じように、後から要素を足す。 */
function add(html: string): Element {
	const container = document.createElement("div");
	container.innerHTML = html;
	const element = container.firstElementChild!;
	document.body.append(element);
	return element;
}

const hidden = (notice: Element) => notice.hasAttribute("data-cp-replaced-notice");

afterEach(() => {
	for (const stop of stops.splice(0)) stop();
	document.body.innerHTML = "";
});

test("通知の無いサイトでは、読み方を返さない", () => {
	expect(createSiteNoticeSource("atcoder", new FakeHttpClient(() => ok({})))).toBeNull();
});

describe("Codeforces の通知", () => {
	const header = `<div class="lang-chooser"><a href="/profile/me">me</a></div>`;
	const notice = (text: string) => `<div class="jGrowl-notification"><div class="close">×</div><div class="header"></div><div class="message">${text}</div></div>`;
	const submission = (id: number, verdict: string | undefined) => ({
		id, contestId: 1, problem: {index: "A", name: "Square"}, ...(verdict && {verdict}),
		testset: "TESTS", passedTestCount: 4, timeConsumedMillis: 15, memoryConsumedBytes: 2048,
	});
	const source = (...submissions: unknown[]) => {
		document.body.innerHTML = header;
		const http = new FakeHttpClient(() => ok({status: "OK", result: submissions}));
		return {http, results: watch(createSiteNoticeSource("codeforces", http))};
	};

	test("判定の通知を隠して、同じ判定の提出の問題名と実行時間を返す", async () => {
		const {http, results} = source(submission(9, "OK"), submission(8, "WRONG_ANSWER"));
		const shown = add(notice("Wrong answer on test 5"));
		await flush();
		expect(hidden(shown)).toBe(true);
		expect(http.requests[0]?.url).toContain("/api/user.status?handle=me");
		expect(results).toMatchObject([{verdict: "WA", title: "A - Square", metrics: ["test 5", "15 ms", "2 KiB"]}]);
		expect(results[0]?.url).toEndWith("/contest/1/submission/8");
	});

	test("判定の通知でない枠は、そのまま残す", async () => {
		const {http, results} = source();
		const shown = add(notice("You have been registered"));
		await flush();
		expect(hidden(shown)).toBe(false);
		expect(http.requests).toHaveLength(0);
		expect(results).toHaveLength(0);
	});

	test("新しい提出が判定中なら取り違えず、通知の内容だけを返す", async () => {
		const {results} = source(submission(9, "TESTING"), submission(8, "OK"));
		add(notice("Accepted"));
		await flush();
		expect(results).toMatchObject([{verdict: "AC", title: "Accepted", metrics: []}]);
		expect(results[0]?.url).toEndWith("/submissions/me");
	});

	test("見張るのをやめると隠す指定を外し、見張り直しても同じ通知は渡さない", async () => {
		source(submission(9, "OK"));
		add(notice("Accepted"));
		await flush();
		stops.splice(0).forEach((stop) => stop());
		expect(document.head.textContent).not.toContain("data-cp-replaced-notice");

		const http = new FakeHttpClient(() => ok({}));
		const again = watch(createSiteNoticeSource("codeforces", http));
		await flush();
		expect(again).toHaveLength(0);
		expect(document.head.textContent).toContain("data-cp-replaced-notice");
	});
});

describe("yukicoder の通知", () => {
	const bar = (html: string) => `<div class="noty_bar"><div class="noty_body">${html}</div><div class="noty_progressbar"></div></div>`;
	const detail = `<div id="content"><table><tr><td>問題</td><td>No.1 道</td></tr>
		<tr><td>実行時間</td><td>13 ms / 2,000 ms</td></tr><tr><td>実行使用メモリ</td><td>6,400 KB</td></tr></table></div>`;
	const judged = bar(`No.1 道<br><a target="_blank" href="/submissions/9">#9</a><br>AC`);

	test("提出の通知を隠して、詳細のページから時間とメモリを読む", async () => {
		const http = new FakeHttpClient(() => ({status: 200, text: detail}));
		const results = watch(createSiteNoticeSource("yukicoder", http));
		const shown = add(judged);
		await flush();
		expect(hidden(shown)).toBe(true);
		expect(http.requests[0]?.url).toEndWith("/submissions/9");
		expect(results).toMatchObject([{verdict: "AC", title: "No.1 道", metrics: ["13 ms", "6,400 KB"]}]);
	});

	test("詳細を読めなければ、通知の内容だけを返す", async () => {
		const results = watch(createSiteNoticeSource("yukicoder", new FakeHttpClient(() => ({status: 500, text: ""}))));
		add(judged);
		await flush();
		expect(results).toMatchObject([{verdict: "AC", title: "No.1 道", metrics: []}]);
	});

	test("提出以外の通知は、そのまま残す", async () => {
		const results = watch(createSiteNoticeSource("yukicoder", new FakeHttpClient(() => ok({}))));
		const shown = add(bar("コピーしました"));
		await flush();
		expect(hidden(shown)).toBe(false);
		expect(results).toHaveLength(0);
	});
});
