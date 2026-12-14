import {afterEach, describe, expect, test} from "bun:test";
import {AojResultSource} from "@adapters/results/aoj";
import {LibraryCheckerResultSource} from "@adapters/results/library-checker";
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

describe("AOJ の提出結果", () => {
	const editorTop = `<div id="editorTop"><div class="el-select"></div></div>`;
	const record = (judgeId: number, status: number, submissionDate: number) => ({
		judgeId, status, submissionDate, problemId: "ITP1_1_A", language: "JAVA", cpuTime: 3, memory: 24_000, accuracy: "1/2",
	});
	const respond = (records: unknown[]) => new FakeHttpClient(({url}) => (url.endsWith("/api/self") ? ok({id: "me"}) : ok(records)));

	test("提出ボタンを押した時刻を、判定を待つ提出にする", () => {
		const source = new AojResultSource(respond([]), new MemoryStore());
		const {found, stop, click} = watchClicks(source, `${editorTop}<div class="editorFooter"><button class="submitBtn">Sign In</button><button class="submitBtn" id="submit">Submit</button></div>`);
		document.querySelector<HTMLElement>(".submitBtn")!.click();
		expect(found).toHaveLength(0);
		click();
		click();
		stop();
		click();
		expect(found).toHaveLength(1);
		expect(found[0]?.id).toStartWith("after:");
	});

	test("押したときの問題名を覚える", () => {
		const source = new AojResultSource(respond([]), new MemoryStore());
		const {found, stop, click} = watchClicks(source, `<div class="problemBody"><h1>Hello World</h1></div>${editorTop}<div class="editorFooter"><button class="submitBtn" id="submit">Submit</button></div>`);
		click();
		stop();
		expect(found[0]?.taskName).toBe("Hello World");
	});

	test("押した後の記録を結果にし、前の提出は使わない", async () => {
		const now = Date.now();
		const source = new AojResultSource(respond([record(11, 1, now + 1000), record(10, 4, now - 60_000)]), new MemoryStore());
		const {finished} = await source.check([pendingOf("after:1", now)]);
		expect(finished.get("after:1")).toMatchObject({verdict: "WA", title: "ITP1_1_A", metrics: ["1/2", "30 ms", "24000 KiB"]});
		expect(finished.get("after:1")?.url).toEndWith("/status/users/me/submissions/1/ITP1_1_A/judge/11/JAVA");
		// 通知した記録は、次に押した分には使わない
		expect((await source.check([pendingOf("after:next")])).finished.size).toBe(0);
	});

	test("後の提出の判定が先に出ても、前の提出を後から通知する", async () => {
		const now = Date.now();
		const records = [record(12, 4, now + 6000), record(11, 5, now)];
		const source = new AojResultSource(respond(records), new MemoryStore());
		const first = await source.check([pendingOf("after:1", now), pendingOf("after:2", now + 6000)]);
		expect([...first.finished.keys()]).toEqual(["after:2"]);
		records[1] = record(11, 1, now);
		expect((await source.check([pendingOf("after:1", now)])).finished.get("after:1")).toMatchObject({verdict: "WA"});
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

	test("判定を始めた直後の「-」や途中の状態では、通知しない", async () => {
		const overview = {status: "WJ", time: -1, memory: -1};
		const source = new LibraryCheckerResultSource(new FakeHttpClient(() => ok({overview})), new FakeTicker(), SUBMIT_TARGET);
		for (const status of ["WJ", "-", "Fetching", "Compiling", "0/20", ""]) {
			overview.status = status;
			const {finished, ok: read} = await source.check([pendingOf("42")]);
			expect([status, finished.size, read]).toEqual([status, 0, true]);
		}
		overview.status = "CE";
		expect((await source.check([pendingOf("42")])).finished.get("42")).toMatchObject({verdict: "CE", metrics: []});
	});
});
