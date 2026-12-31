import {afterEach, expect, setSystemTime, test} from "bun:test";
import {createHistoryCache, MemoryStorage} from "@cp-tools/shared/site";
import {createContestCache} from "../../apps/solve-times/adapters/contest-cache";
import type {Contest} from "../../apps/solve-times/domain/contest";
import type {UserRecords} from "../../apps/solve-times/domain/record";
import {loadUser, type ProblemsApi, type Progress} from "../../apps/solve-times/load-user";
import {createFakeApi, submission, type FakeData} from "./fake-api";

const HOUR = 60 * 60;
const DAY = 24 * HOUR;
const at = (text: string): number => Date.parse(`${text}+09:00`) / 1000;

const contest = (id: string, start: number, rated = true): Contest => ({id, start, end: start + 2 * HOUR, rated});

/** now に取得したときの結果と、途中の知らせ。途中で失敗しても知らせを見られるように、progress を渡せる。 */
async function load(api: ProblemsApi, storage: Storage, now: number, progress: Progress[] = []): Promise<{data: UserRecords; progress: readonly Progress[]}> {
	setSystemTime(now * 1000);
	const data = await loadUser("someone", {api, contests: createContestCache(storage), histories: createHistoryCache(storage), signal: new AbortController().signal, onProgress: step => progress.push(step)});
	return {data, progress};
}

const solvesOf = ({records}: UserRecords) => records.map(({id, solves}) => [id, ...solves.map(({letter, elapsed, wrong}) => `${letter} ${elapsed} ${wrong}`)]);

afterEach(() => {
	setSystemTime();
});

test("成績にある対象の回の記録を、提出を古い順に読みながら求める", async () => {
	const data: FakeData = {
		attended: [contest("abc300", 10 * DAY), contest("abc301", 20 * DAY), contest("ahc020", 30 * DAY)],
		submissions: [
			submission(1, 5 * DAY, "abc200", "a", "AC"),
			submission(2, 10 * DAY + 60, "abc300", "a", "AC"),
			submission(3, 10 * DAY + 90, "abc300", "b", "WA"),
			submission(4, 10 * DAY + 100, "abc300", "b", "AC"),
			submission(5, 11 * DAY, "abc200", "b", "AC"),
			submission(6, 12 * DAY, "abc200", "c", "AC"),
			submission(7, 20 * DAY + 30, "abc301", "a", "AC"),
			submission(8, 21 * DAY, "abc200", "d", "AC"),
		],
	};
	const api = createFakeApi(data, 4);
	const {data: result, progress} = await load(api, new MemoryStorage(), 100 * DAY);
	expect(solvesOf(result)).toEqual([["abc300", "A 60 0", "B 100 1"], ["abc301", "A 30 0"]]);
	expect(api.requests).toEqual([0, 10 * DAY + 100, 20 * DAY + 30]);
	expect(progress.map(({data: {records}, reading}) => [records.length, reading?.until])).toEqual([[0, 10 * DAY + 100], [1, 20 * DAY + 30]]);
});

test("同じ時刻の提出が2回の取得に分かれても、読み落とさない", async () => {
	const data: FakeData = {
		attended: [contest("abc300", 10 * DAY)],
		submissions: [
			submission(1, 10 * DAY + 60, "abc300", "a", "AC"),
			submission(2, 10 * DAY + 90, "abc300", "b", "WA"),
			submission(3, 10 * DAY + 90, "abc300", "c", "AC"),
			submission(4, 10 * DAY + 95, "abc300", "b", "AC"),
		],
	};
	const {data: result} = await load(createFakeApi(data, 2), new MemoryStorage(), 100 * DAY);
	expect(solvesOf(result)).toEqual([["abc300", "A 60 0", "C 90 0", "B 95 1"]]);
});

test("保存した記録を先に渡し、新しい回だけを読み足す", async () => {
	const data: FakeData = {attended: [contest("abc300", 10 * DAY)], submissions: [submission(1, 10 * DAY + 60, "abc300", "a", "AC")]};
	const storage = new MemoryStorage();
	await load(createFakeApi(data), storage, 50 * DAY);

	data.attended = [...data.attended, contest("abc301", 60 * DAY)];
	data.submissions = [...data.submissions, submission(2, 60 * DAY + 70, "abc301", "a", "AC")];
	const api = createFakeApi(data);
	const {data: result, progress} = await load(api, storage, 70 * DAY);
	expect(api.requests).toEqual([47 * DAY]);
	expect(progress[0]).toMatchObject({data: {records: [{id: "abc300"}]}, reading: null});
	expect(solvesOf(result)).toEqual([["abc300", "A 60 0"], ["abc301", "A 70 0"]]);
});

test("終わって3日以内に読んだ回は、次の取得で読み直す", async () => {
	const data: FakeData = {attended: [contest("abc300", 10 * DAY)], submissions: [submission(1, 10 * DAY + 60, "abc300", "a", "AC")]};
	const storage = new MemoryStorage();
	await load(createFakeApi(data), storage, 11 * DAY);

	// 遅れて反映された提出と、ジャッジのやり直し
	data.submissions = [submission(1, 10 * DAY + 60, "abc300", "a", "WA"), submission(2, 10 * DAY + 80, "abc300", "a", "AC")];
	const api = createFakeApi(data);
	expect(solvesOf((await load(api, storage, 20 * DAY)).data)).toEqual([["abc300", "A 80 1"]]);
	expect(api.requests).toEqual([8 * DAY]);
});

test("後から成績に載った回を読み足し、Rated かどうかは今の成績に合わせる", async () => {
	const data: FakeData = {
		attended: [contest("abc301", 20 * DAY)],
		submissions: [submission(1, 10 * DAY + 60, "abc300", "a", "AC"), submission(2, 20 * DAY + 70, "abc301", "a", "AC")],
	};
	const storage = new MemoryStorage();
	await load(createFakeApi(data), storage, 50 * DAY);

	data.attended = [contest("abc300", 10 * DAY), contest("abc301", 20 * DAY, false)];
	const {data: result} = await load(createFakeApi(data), storage, 51 * DAY);
	expect(result.records.map(({id, rated, solves}) => [id, rated, solves.length])).toEqual([["abc300", true, 1], ["abc301", false, 1]]);
});

test("成績に載らない AWC は、提出から見つける。解かなかった回は残さない", async () => {
	const start = at("2026-02-10T20:00");
	const api = createFakeApi({
		attended: [contest("abc445", at("2026-02-14T21:00"))],
		submissions: [submission(1, start + 45, "awc0002", "a", "AC"), submission(2, start + 95, "awc0002", "b", "AC")],
	});
	const {data} = await load(api, new MemoryStorage(), at("2026-02-20T12:00"));
	// ABC は出たことが成績から分かるので、1問も解いていなくても残す
	expect(solvesOf(data)).toEqual([["awc0002", "A 45 0", "B 95 0"], ["abc445"]]);
});

test("ジャッジのやり直しで AC が無くなった AWC は、記録から除く", async () => {
	const [first, second] = [at("2026-02-10T20:00"), at("2026-02-11T20:00")];
	const data: FakeData = {attended: [], submissions: [submission(1, first + 45, "awc0002", "a", "AC"), submission(2, second + 50, "awc0003", "a", "AC")]};
	const storage = new MemoryStorage();
	await load(createFakeApi(data), storage, at("2026-02-12T12:00"));
	data.submissions = [submission(1, first + 45, "awc0002", "a", "AC"), submission(2, second + 50, "awc0003", "a", "WA")];
	expect(solvesOf((await load(createFakeApi(data), storage, at("2026-02-13T12:00"))).data)).toEqual([["awc0002", "A 45 0"]]);
});

test("提出をほかのツールで先に読んでいれば、成績を読んだらすぐに記録を渡す", async () => {
	const data: FakeData = {attended: [contest("abc300", 10 * DAY)], submissions: [submission(1, 10 * DAY + 60, "abc300", "a", "AC")]};
	const storage = new MemoryStorage();
	createHistoryCache(storage).set({user: "someone", until: 50 * DAY, readUntil: 47 * DAY, submissions: data.submissions});
	const api = createFakeApi(data);
	const {progress} = await load(api, storage, 51 * DAY);
	expect(progress.map(({data: {records}, reading}) => [records.length, reading])).toEqual([[1, null]]);
	expect(api.requests).toEqual([47 * DAY]);
});

test("成績を保存していなくても、保存した提出から AWC の記録を先に渡す", async () => {
	const data: FakeData = {attended: [], submissions: [submission(1, at("2026-02-10T20:00") + 45, "awc0002", "a", "AC")]};
	const storage = new MemoryStorage();
	await load(createFakeApi(data), storage, at("2026-02-12T12:00"));

	const progress: Progress[] = [];
	const stopped: ProblemsApi = {...createFakeApi(data), attended: () => Promise.reject(new Error("stopped"))};
	await expect(load(stopped, storage, at("2026-02-13T12:00"), progress)).rejects.toThrow("stopped");
	expect(progress.map(step => solvesOf(step.data))).toEqual([[["awc0002", "A 45 0"]]]);
});

test("成績を読んだ後に提出を読めなくても、新しい成績で求め直した記録を渡す", async () => {
	const data: FakeData = {
		attended: [contest("abc300", 10 * DAY)],
		submissions: [submission(1, 10 * DAY + 60, "abc300", "a", "AC"), submission(2, 20 * DAY + 70, "abc301", "a", "AC")],
	};
	const storage = new MemoryStorage();
	await load(createFakeApi(data), storage, 50 * DAY);

	data.attended = [...data.attended, contest("abc301", 20 * DAY)];
	const progress: Progress[] = [];
	const stopped: ProblemsApi = {...createFakeApi(data), submissions: () => Promise.reject(new Error("stopped"))};
	await expect(load(stopped, storage, 51 * DAY, progress)).rejects.toThrow("stopped");
	expect(progress.map(step => solvesOf(step.data))).toEqual([[["abc300", "A 60 0"]], [["abc300", "A 60 0"], ["abc301", "A 70 0"]]]);
});

test("途中で失敗したら、次はそこまでの記録を先に渡し、続きから読む", async () => {
	const data: FakeData = {
		attended: [contest("abc300", 10 * DAY), contest("abc301", 20 * DAY)],
		submissions: [submission(1, 10 * DAY + 60, "abc300", "a", "AC"), submission(2, 15 * DAY, "abc200", "a", "AC"), submission(3, 20 * DAY + 70, "abc301", "a", "AC")],
	};
	const storage = new MemoryStorage();
	const failing = createFakeApi(data, 2);
	const stopped: ProblemsApi = {
		...failing,
		submissions: async (...request) => {
			if (failing.requests.length === 1) throw new Error("stopped");
			return failing.submissions(...request);
		},
	};
	await expect(load(stopped, storage, 50 * DAY)).rejects.toThrow("stopped");

	const api = createFakeApi(data);
	const {data: result, progress} = await load(api, storage, 50 * DAY);
	expect(solvesOf(progress[0]!.data)).toEqual([["abc300", "A 60 0"]]);
	expect(solvesOf(result)).toEqual([["abc300", "A 60 0"], ["abc301", "A 70 0"]]);
	expect(api.requests).toEqual([15 * DAY]);
});
