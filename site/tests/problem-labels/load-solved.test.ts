import {expect, test} from "bun:test";
import type {ProblemsSubmission} from "@cp-tools/shared";
import {loadSolved, type SolvedRecord} from "../../apps/problem-labels/load-solved";

const {signal} = new AbortController();
const submission = (id: number, time: number, problem: string, result = "AC"): ProblemsSubmission => ({id, epoch_second: time, problem_id: problem, contest_id: "abc300", result});

/** 提出を、1回に size 件ずつ返す。 */
function readerOf(submissions: readonly ProblemsSubmission[], size: number) {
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

test("AC した問題を最後まで読み、途中の記録も渡す", async () => {
	const reader = readerOf([submission(1, 10, "a"), submission(2, 20, "b", "WA"), submission(3, 20, "c"), submission(4, 30, "a")], 3);
	const partial: SolvedRecord[] = [];
	const ratios: number[] = [];
	const record = await loadSolved("someone", {reader, saved: null, signal, onProgress: (value, ratio) => {
		partial.push(value);
		ratios.push(ratio);
	}});
	expect(reader.requests).toEqual([0, 20, 30]);
	expect(ratios.every((ratio, i) => ratio > (ratios[i - 1] ?? 0) && ratio <= 1)).toBeTrue();
	expect(record.ids).toEqual(["a", "c"]);
	expect(partial.map(({fetchedAt, readUntil}) => [fetchedAt, readUntil])).toEqual([[0, 20], [0, 30]]);
	expect(record.fetchedAt).toBeGreaterThan(record.readUntil);
});

test("保存した記録があれば、続きだけを読む", async () => {
	const reader = readerOf([submission(1, 10, "a"), submission(2, 50, "b")], 500);
	const record = await loadSolved("someone", {reader, saved: {user: "someone", fetchedAt: 45, readUntil: 40, ids: ["a"]}, signal, onProgress: () => {}});
	expect(reader.requests).toEqual([40]);
	expect(record.ids).toEqual(["a", "b"]);
});

test("同じ時刻の提出が1回の上限を超えても、止まらずに先へ進む", async () => {
	const reader = readerOf([submission(1, 10, "a"), submission(2, 10, "b"), submission(3, 11, "c")], 2);
	expect((await loadSolved("someone", {reader, saved: null, signal, onProgress: () => {}})).ids).toEqual(["a", "b", "c"]);
});

test("やめた後に届いた結果は、使わない", async () => {
	const controller = new AbortController();
	const reader = {submissions: () => {
		controller.abort();
		return Promise.resolve({submissions: [submission(1, 10, "a")], isLast: false});
	}};
	const progress: SolvedRecord[] = [];
	await expect(loadSolved("someone", {reader, saved: null, signal: controller.signal, onProgress: value => progress.push(value)})).rejects.toThrow();
	expect(progress).toEqual([]);
});
