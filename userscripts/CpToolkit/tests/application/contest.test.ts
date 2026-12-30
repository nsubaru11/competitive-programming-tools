import {describe, expect, test} from "bun:test";
import {Logger} from "@cp-tools/shared";
import {ClarificationCounter} from "@application/contest/clarification-counter";
import {loadLatestContests} from "@application/contest/latest-contests";
import {loadContestTasks} from "@application/contest/task-list";
import {VirtualParticipations} from "@application/contest/virtual-participation";
import {FakeHttpClient, MemoryStore} from "../support/fakes";

describe("loadContestTasks", () => {
	const tasks = [{url: "/contests/abc1/tasks/abc1_a", label: "A", name: "First"}];
	const dependencies = (http: FakeHttpClient, state = new MemoryStore()) => ({
		site: http,
		state,
		parse: () => tasks,
		cacheDays: 10,
		locale: "ja" as const,
	});

	test("一度取得した問題一覧はキャッシュを使う", async () => {
		const http = new FakeHttpClient(() => ({status: 200, text: ""}));
		const state = new MemoryStore();
		await loadContestTasks("abc1", dependencies(http, state));
		expect(await loadContestTasks("abc1", dependencies(http, state))).toEqual(tasks);
		expect(http.requests).toHaveLength(1);
	});

	test("表示中の表が空のときは取得し直す", async () => {
		const http = new FakeHttpClient(() => ({status: 200, text: ""}));
		expect(await loadContestTasks("abc1", {...dependencies(http), readCurrent: () => []})).toEqual(tasks);
		expect(http.requests).toHaveLength(1);
	});

	test("取得に失敗したら null を返す", async () => {
		const http = new FakeHttpClient(() => ({status: 404, text: ""}));
		expect(await loadContestTasks("abc1", dependencies(http))).toBeNull();
	});

	test("表示の言語が変わったら取得し直す", async () => {
		const http = new FakeHttpClient(() => ({status: 200, text: ""}));
		const state = new MemoryStore();
		await loadContestTasks("abc1", dependencies(http, state));
		await loadContestTasks("abc1", {...dependencies(http, state), locale: "en"});
		await loadContestTasks("abc1", {...dependencies(http, state), locale: "en"});
		expect(http.requests).toHaveLength(2);
	});

	test("同じコンテストでも保持期限に達したら取得し直す", async () => {
		const http = new FakeHttpClient(() => ({status: 200, text: ""}));
		const state = new MemoryStore();
		state.set("task-dropdown:tasks", {abc1: {tasks: [{...tasks[0]!, name: "Old"}], lastAccess: Date.now() - 10 * 86_400_000, locale: "ja"}});
		expect(await loadContestTasks("abc1", dependencies(http, state))).toEqual(tasks);
		expect(http.requests).toHaveLength(1);
	});

	test("保持期間を過ぎたコンテストをキャッシュから消す", async () => {
		const http = new FakeHttpClient(() => ({status: 200, text: ""}));
		const state = new MemoryStore();
		state.set("task-dropdown:tasks", {old: {tasks: [], lastAccess: 0, locale: "ja"}});
		await loadContestTasks("abc1", dependencies(http, state));
		expect(Object.keys(state.get("task-dropdown:tasks") as object)).toEqual(["abc1"]);
	});
});

describe("ClarificationCounter", () => {
	test("増えた件数を返す", () => {
		const counter = new ClarificationCounter(new MemoryStore());
		expect(counter.update("abc1", 2)).toBe(2);
		expect(counter.update("abc1", 2)).toBe(0);
		expect(counter.update("abc1", 3)).toBe(1);
		expect(counter.update("abc2", 1)).toBe(1);
	});

	test("件数が減っても通知しない", () => {
		const counter = new ClarificationCounter(new MemoryStore());
		counter.update("abc1", 3);
		expect(counter.update("abc1", 2)).toBe(0);
		expect(counter.update("abc1", 3)).toBe(1);
	});
});

describe("VirtualParticipations", () => {
	test("コンテストごとに開始時刻を記憶して忘れる", () => {
		const participations = new VirtualParticipations(new MemoryStore());
		participations.record("abc1", 100);
		participations.record("abc2", 200);
		participations.forget("abc1");
		expect(participations.startOf("abc1")).toBeNull();
		expect(participations.startOf("abc2")).toBe(200);
	});
});

describe("loadContestTasks の記憶", () => {
	test("空の一覧は記憶せず、次回に取得し直す", async () => {
		const state = new MemoryStore();
		const site = new FakeHttpClient(() => ({status: 200, text: ""}));
		const parse = () => [];
		await loadContestTasks("abc1", {site, state, parse, cacheDays: 10, locale: "ja"});
		await loadContestTasks("abc1", {site, state, parse, cacheDays: 10, locale: "ja"});
		expect(site.requests).toHaveLength(2);
	});
});

describe("loadLatestContests", () => {
	const contest = {
		id: "abc2",
		name: "AtCoder Beginner Contest 2",
		marks: [{text: "◉", className: "user-blue", title: ""}],
	};
	const scheduled = {...contest, startMs: 0, endMs: 1};
	const lists = {next: [contest], schedule: [scheduled]};
	const readable = () => new FakeHttpClient(() => ({status: 200, text: "table"}));
	const load = (site: FakeHttpClient, state: MemoryStore, now = 0, locale: "ja" | "en" = "ja") => loadLatestContests(60, {
		site,
		state,
		logger: new Logger(),
		parseNext: html => (html === "table" ? [contest] : []),
		parseSchedule: html => (html === "table" ? [scheduled] : []),
		now,
		locale,
	});

	test("ホームとコンテスト一覧の表を読み、保持期間内は通信しない", async () => {
		const state = new MemoryStore();
		const site = readable();
		expect(await load(site, state)).toEqual(lists);
		expect(site.requests.map(({url}) => url)).toEqual(["/home", "/contests/"]);

		expect(await load(site, state, 59 * 60 * 1000)).toMatchObject(lists);
		expect(site.requests).toHaveLength(2);
		await load(site, state, 60 * 60 * 1000);
		expect(site.requests).toHaveLength(4);
	});

	test("表示の言語が変わったら、保持期間内でも読み直す", async () => {
		const state = new MemoryStore();
		const site = readable();
		await load(site, state);
		await load(site, state, 0, "en");
		await load(site, state, 0, "en");
		expect(site.requests).toHaveLength(4);
	});

	test("片方でも取得できないか、表を読めなければ記憶しない", async () => {
		const state = new MemoryStore();
		const failed = new FakeHttpClient(({url}) => ({status: url === "/home" ? 503 : 200, text: "table"}));
		expect(await load(failed, state)).toEqual({next: [], schedule: [scheduled]});
		const changed = new FakeHttpClient(({url}) => ({status: 200, text: url === "/home" ? "table" : "changed"}));
		expect(await load(changed, state)).toEqual({next: [contest], schedule: []});
		expect(state.get("latest-contests:cache")).toBeUndefined();
	});

	test("以前の形式の記憶は使わない", async () => {
		const state = new MemoryStore();
		state.set("latest-contests:cache", {fetchedAt: 0, locale: "ja", contests: [contest]});
		const site = readable();
		expect(await load(site, state)).toEqual(lists);
		expect(site.requests).toHaveLength(2);
	});
});
