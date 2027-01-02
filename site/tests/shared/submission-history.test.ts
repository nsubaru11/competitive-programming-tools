import {expect, test} from "bun:test";
import {createHistoryCache, MemoryStorage, type ProblemsSubmission, readHistory, type SubmissionHistory} from "@cp-tools/shared/site";

const {signal} = new AbortController();
const submission = (id: number, time: number, problem: string, result = "AC", contest = "abc300", user = "someone"): ProblemsSubmission => ({id, epoch_second: time, problem_id: `abc300_${problem}`, contest_id: contest, result, user_id: user});

/** 提出を、1回に size 件ずつ返す。 */
function readerOf(submissions: readonly ProblemsSubmission[], size = 500) {
	const requests: number[] = [];
	return {
		requests,
		submissions: (_user: string, from: number) => {
			requests.push(from);
			const page = submissions.filter(({epoch_second: time}) => time >= from).slice(0, size);
			return Promise.resolve({submissions: page, isLast: page.length < size});
		},
	};
}

const textOf = ({submissions}: SubmissionHistory): readonly string[] => submissions.map(({epoch_second: time, problem_id: problem, result}) => `${time} ${problem.at(-1)} ${result}`);

test("最後まで読み、途中の提出も渡して保存する", async () => {
	const cache = createHistoryCache(new MemoryStorage());
	const reader = readerOf([submission(1, 10, "a"), submission(3, 20, "c"), submission(2, 20, "b", "WA"), submission(4, 30, "d", "AC", "past-contest")], 3);
	const partial: SubmissionHistory[] = [];
	const history = await readHistory("someone", {
		reader, cache, signal, onProgress: (value, {ratio}) => {
			partial.push(value);
			expect(ratio).toBeWithin(0, 1);
			expect(cache.get("someone")).toEqual(value);
		}
	});
	expect(reader.requests).toEqual([0, 20, 30]);
	expect(partial.map(({until, readUntil}) => [until, readUntil])).toEqual([[20, 20], [30, 30]]);
	expect(textOf(history)).toEqual(["10 a AC", "20 b WA", "20 c AC", "30 d AC"]);
	// コンテストが問題の ID と違っても、保存して元に戻る
	expect(history.submissions.at(-1)!.contest_id).toBe("past-contest");
	expect(cache.get("someone")).toEqual(history);
});

test("保存してあれば、続きだけを読み、読み直した期間は新しい結果に入れ替える", async () => {
	const cache = createHistoryCache(new MemoryStorage());
	cache.set({user: "someone", until: 45, readUntil: 40, submissions: [submission(1, 10, "a"), submission(2, 42, "b")].map(({id: _, user_id: _user, ...rest}) => rest)});
	const reader = readerOf([submission(2, 42, "b", "WA"), submission(3, 50, "c")]);
	const history = await readHistory("someone", {reader, cache, signal, onProgress: () => {}});
	expect(reader.requests).toEqual([40]);
	expect(textOf(history)).toEqual(["10 a AC", "42 b WA", "50 c AC"]);
	expect(history.until - history.readUntil).toBe(3 * 24 * 60 * 60);
});

test("同じ時刻の提出が1回の上限に達しても、止まらずに次の時刻へ進む", async () => {
	const reader = readerOf([submission(1, 10, "a"), submission(2, 10, "b"), submission(3, 11, "c")], 2);
	expect(textOf(await readHistory("someone", {reader, cache: createHistoryCache(new MemoryStorage()), signal, onProgress: () => {}}))).toEqual(["10 a AC", "10 b AC", "11 c AC"]);
});

test("提出が無ければ保存せず、やめた後に届いた結果は使わない", async () => {
	const cache = createHistoryCache(new MemoryStorage());
	await readHistory("someone", {reader: readerOf([]), cache, signal, onProgress: () => {}});
	expect(cache.users()).toEqual([]);

	const controller = new AbortController();
	const reader = {
		submissions: () => {
			controller.abort();
			return Promise.resolve({submissions: [submission(1, 10, "a")], isLast: true});
		}
	};
	await expect(readHistory("someone", {reader, cache, signal: controller.signal, onProgress: () => {}})).rejects.toThrow();
	expect(cache.users()).toEqual([]);
});

test("ID の大文字と小文字が違っても読み、正しい表記で保存する", async () => {
	const cache = createHistoryCache(new MemoryStorage());
	const partial: string[] = [];
	const read = (user: string, submissions: readonly ProblemsSubmission[]): Promise<SubmissionHistory> => readHistory(user, {reader: readerOf(submissions, 2), cache, signal, onProgress: value => partial.push(value.user)});
	expect((await read("SOMEONE", [submission(1, 10, "a"), submission(2, 20, "b"), submission(3, 30, "c")])).user).toBe("someone");
	expect([partial, cache.users()]).toEqual([["someone", "someone"], ["someone"]]);
	// 新しい提出が無くても、保存した表記を使う
	expect((await read("SomeOne", [])).user).toBe("someone");
});

test("大文字と小文字だけを変えた人は、今の表記にする", async () => {
	const reader = readerOf([submission(1, 10, "a", "AC", "abc300", "SomeOne"), submission(2, 20, "b")]);
	expect((await readHistory("SomeOne", {reader, cache: createHistoryCache(new MemoryStorage()), signal, onProgress: () => {}})).user).toBe("SomeOne");
	const cache = createHistoryCache(new MemoryStorage());
	cache.set({user: "SomeOne", until: 15, readUntil: 15, submissions: []});
	expect((await readHistory("SomeOne", {reader, cache, signal, onProgress: () => {}})).user).toBe("someone");
});
