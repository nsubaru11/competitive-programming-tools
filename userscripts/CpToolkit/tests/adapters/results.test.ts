import {afterEach, describe, expect, test} from "bun:test";
import {AojResultSource} from "@adapters/results/aoj";
import {CodeforcesResultSource} from "@adapters/results/codeforces";
import {LibraryCheckerResultSource} from "@adapters/results/library-checker";
import {YukicoderResultSource} from "@adapters/results/yukicoder";
import {verdictKind} from "@domain/submission/verdict";
import type {PendingSubmission} from "@application/submission/pending-submissions";
import {FakeHttpClient, FakeTicker, MemoryStore} from "../support/fakes";

const ok = (value: unknown) => ({status: 200, text: JSON.stringify(value)});
const pendingOf = (id: string, addedAt = Date.now()): PendingSubmission => ({id, contestId: "", taskName: "", addedAt});
const SUBMIT_TARGET = {editor: "ace", editorElements: [], submitButtons: ["#submit"]} as const;

/** ページに提出ボタンを置き、見つかった提出を集める。 */
function watchClicks(source: {watch(found: (submissions: readonly PendingSubmission[]) => void): () => void}, buttons = `<button id="submit" type="button">Submit</button>`) {
	document.body.innerHTML = buttons;
	const found: PendingSubmission[] = [];
	const stop = source.watch((submissions) => found.push(...submissions));
	const click = () => document.querySelector<HTMLElement>("#submit")!.click();
	return {found, stop, click};
}

afterEach(() => {
	document.body.innerHTML = "";
	history.replaceState(null, "", "/");
});

test("正解、不正解、どちらでもない判定を分ける", () => {
	expect(["AC", "TLE", "PT", "IE"].map(verdictKind)).toEqual(["accepted", "rejected", "other", "other"]);
});

describe("Codeforces の提出結果", () => {
	const row = (id: string, handle: string, waiting: boolean) => `<tr data-submission-id="${id}">
		<td>${id}</td><td>now</td><td class="status-party-cell"><a href="/profile/${handle}">${handle}</a></td>
		<td>1A - Square</td><td>Java</td><td class="status-verdict-cell" waiting="${waiting}">Running</td></tr>`;
	const header = `<div class="lang-chooser"><a href="/profile/me">me</a></div>`;
	const submission = (id: number, verdict: string | undefined) => ({
		id, contestId: 1, problem: {index: "A", name: "Square"}, ...(verdict && {verdict}),
		testset: "TESTS", creationTimeSeconds: Math.floor(Date.now() / 1000), passedTestCount: 4, timeConsumedMillis: 15, memoryConsumedBytes: 2048,
	});

	test("自分の判定中の提出だけを集める", () => {
		document.body.innerHTML = `${header}<table>${row("1", "me", true)}${row("2", "other", true)}${row("3", "me", false)}</table>`;
		const found: PendingSubmission[] = [];
		new CodeforcesResultSource(new FakeHttpClient(() => ok({})), new MemoryStore()).watch((submissions) => found.push(...submissions));
		expect(found.map(({id, taskName}) => [id, taskName])).toEqual([["1", "1A - Square"]]);
	});

	test("API の判定を短い形にし、判定中のものは待つ", async () => {
		document.body.innerHTML = header;
		const http = new FakeHttpClient(() => ok({status: "OK", result: [submission(1, "WRONG_ANSWER"), submission(2, "TESTING"), submission(3, undefined)]}));
		const outcome = await new CodeforcesResultSource(http, new MemoryStore()).check(["1", "2", "3"].map((id) => pendingOf(id)));
		expect(http.requests[0]?.url).toContain("/api/user.status?handle=me");
		expect(outcome.ok).toBe(true);
		expect([...outcome.finished.keys()]).toEqual(["1"]);
		expect(outcome.finished.get("1")).toMatchObject({verdict: "WA", title: "A - Square", metrics: ["test 5", "15 ms", "2 KiB"]});
		expect(outcome.finished.get("1")?.url).toEndWith("/contest/1/submission/1");
	});

	test("提出ボタンを押した時刻を待ち、開いたときに判定が終わっていても通知する", async () => {
		const source = new CodeforcesResultSource(new FakeHttpClient(() => ok({status: "OK", result: [submission(7, "OK")]})), new MemoryStore());
		document.body.innerHTML = `${header}<form><textarea name="source"></textarea><input type="submit" id="submit"></form>
			<form><input name="handleOrEmail"><input type="submit" id="login"></form>`;
		const found: PendingSubmission[] = [];
		const stop = source.watch((submissions) => found.push(...submissions));
		document.querySelector<HTMLElement>("#login")!.click();
		expect(found).toHaveLength(0);
		document.querySelector<HTMLElement>("#submit")!.click();
		stop();
		const {finished} = await source.check(found);
		expect(finished.get(found[0]!.id)).toMatchObject({verdict: "AC"});
		// 通知した提出は、次に押した分には使わない
		expect((await source.check([pendingOf("after:next")])).finished.size).toBe(0);
	});

	test("同じ提出を番号でも待っていれば、通知は1つにする", async () => {
		document.body.innerHTML = header;
		const source = new CodeforcesResultSource(new FakeHttpClient(() => ok({status: "OK", result: [submission(7, "OK")]})), new MemoryStore());
		const outcome = await source.check([pendingOf("after:1"), pendingOf("7")]);
		expect([...outcome.finished.keys()]).toEqual(["7"]);
		expect(outcome.dropped).toEqual(["after:1"]);
	});
});

describe("AOJ の提出結果", () => {
	const record = (judgeId: number, status: number, submissionDate: number) => ({
		judgeId, status, submissionDate, problemId: "ITP1_1_A", language: "JAVA", cpuTime: 3, memory: 24_000, accuracy: "1/2",
	});
	const respond = (records: unknown[]) => new FakeHttpClient(({url}) => (url.endsWith("/api/self") ? ok({id: "me"}) : ok(records)));

	test("提出ボタンを押した時刻を、判定を待つ提出にする", () => {
		const source = new AojResultSource(respond([]), new MemoryStore());
		const {found, stop, click} = watchClicks(source, `<div class="editorFooter"><button class="submitBtn">Sign In</button><button class="submitBtn" id="submit">Submit</button></div>`);
		document.querySelector<HTMLElement>(".submitBtn")!.click();
		expect(found).toHaveLength(0);
		click();
		click();
		stop();
		click();
		expect(found).toHaveLength(1);
		expect(found[0]?.id).toStartWith("after:");
	});

	test("押した後の記録を結果にし、前の提出は使わない", async () => {
		const now = Date.now();
		const source = new AojResultSource(respond([record(11, 1, now + 1000), record(10, 4, now - 60_000)]), new MemoryStore());
		const {finished} = await source.check([pendingOf("after:1", now)]);
		expect(finished.get("after:1")).toMatchObject({verdict: "WA", title: "ITP1_1_A", metrics: ["1/2", "30 ms", "24000 KiB"]});
		expect(finished.get("after:1")?.url).toEndWith("/status/users/me/submissions/1/ITP1_1_A/judge/11/JAVA");
	});

	test("判定中は待ち、記録が現れないまま時間が経ったら諦める", async () => {
		const now = Date.now();
		const source = new AojResultSource(respond([record(11, 5, now)]), new MemoryStore());
		const outcome = await source.check([pendingOf("after:1", now), pendingOf("after:2", now - 600_000)]);
		expect(outcome.finished.size).toBe(0);
		expect(outcome.dropped).toEqual([]);
		const empty = new AojResultSource(respond([]), new MemoryStore());
		expect((await empty.check([pendingOf("after:2", now - 600_000)])).dropped).toEqual(["after:2"]);
	});
});

describe("yukicoder の提出結果", () => {
	const detail = (status: string, author: string) => `<a id="usermenu-btn" href="/users/1">me</a><div id="content"><table>
		<tr><td>問題</td><td>No.1 道</td></tr><tr><td>ユーザー</td><td><a href="/problems/no/1/submissions?submitter=${author}"></a><a href="/users/${author}">u</a></td></tr>
		<tr><td>結果</td><td><span id="status">${status}</span></td></tr>
		<tr><td>実行時間</td><td>13 ms / 2,000 ms</td></tr><tr><td>実行使用メモリ</td><td>6,400 KB</td></tr></table></div>`;
	const target = {editor: "ace", editorElements: [], submitButtons: ["#submit_form input"]} as const;
	const watch = (html: string, state = new MemoryStore()) => {
		history.replaceState(null, "", "/submissions/9");
		document.body.innerHTML = html;
		const found: PendingSubmission[] = [];
		new YukicoderResultSource(new FakeHttpClient(() => ok({})), state, target).watch((submissions) => found.push(...submissions))();
		return found.map(({id, taskName}) => [id, taskName]);
	};

	test("自分の判定中の提出のページだけを登録する", () => {
		expect(watch(detail("WJ", "1"))).toEqual([["9", "No.1 道"]]);
		expect(watch(detail("AC", "1"))).toEqual([]);
		expect(watch(detail("WJ", "2"))).toEqual([]);
	});

	test("提出した直後は、判定が終わっていても一度だけ登録する", () => {
		const state = new MemoryStore();
		document.body.innerHTML = `<form id="submit_form"><input type="button"></form>`;
		const stop = new YukicoderResultSource(new FakeHttpClient(() => ok({})), state, target).watch(() => undefined);
		document.querySelector("input")!.click();
		stop();
		expect(watch(detail("AC", "1"), state)).toEqual([["9", "No.1 道"]]);
		expect(watch(detail("AC", "1"), state)).toEqual([]);
	});

	test("判定が出たら、詳細のページから時間とメモリを読む", async () => {
		let status = "WJ";
		const http = new FakeHttpClient(({url}) => (url.endsWith("/status") ? ok({status}) : {status: 200, text: detail("AC", "1")}));
		const source = new YukicoderResultSource(http, new MemoryStore(), target);
		expect((await source.check([pendingOf("9")])).finished.size).toBe(0);
		status = "AC";
		const {finished} = await source.check([pendingOf("9")]);
		expect(finished.get("9")).toMatchObject({verdict: "AC", title: "No.1 道", metrics: ["13 ms", "6,400 KB"]});
	});
});

describe("Library Checker の提出結果", () => {
	test("提出ボタンを押して提出のページへ移ったら、その番号を登録する", () => {
		const ticker = new FakeTicker();
		const source = new LibraryCheckerResultSource(new FakeHttpClient(() => ok({})), ticker, SUBMIT_TARGET);
		const {found, stop, click} = watchClicks(source);
		click();
		ticker.tick();
		expect(found).toHaveLength(0);
		history.replaceState(null, "", "/submission/42");
		ticker.tick();
		expect(found.map(({id}) => id)).toEqual(["42"]);
		expect(ticker.listeners.size).toBe(0);
		stop();
	});

	test("API の秒とバイトを、ミリ秒と KiB にする", async () => {
		const overview = {status: "3/20", problem_title: "Static Range Sum", time: 0.569, memory: 4096};
		const http = new FakeHttpClient(() => ok({overview}));
		const source = new LibraryCheckerResultSource(http, new FakeTicker(), SUBMIT_TARGET);
		expect((await source.check([pendingOf("42")])).finished.size).toBe(0);
		overview.status = "AC";
		const {finished} = await source.check([pendingOf("42")]);
		expect(finished.get("42")).toMatchObject({verdict: "AC", title: "Static Range Sum", metrics: ["569 ms", "4 KiB"]});
	});
});
