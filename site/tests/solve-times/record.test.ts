import {expect, test} from "bun:test";
import type {Contest} from "../../apps/solve-times/domain/contest";
import {recordOf, type Submission} from "../../apps/solve-times/domain/record";

const contest: Contest = {id: "abc300", start: 10_000, end: 16_000, rated: true};
let id = 0;

function submit(time: number, problem: string, result: string, contestId = "abc300"): Submission {
	return {id: ++id, epoch_second: time, problem_id: problem, contest_id: contestId, result};
}

test("解いた順に、開始からの時間と誤答の数を求める", () => {
	const {solves} = recordOf(contest, [
		submit(10_076, "abc300_a", "AC"),
		submit(10_200, "abc300_c", "WA"),
		submit(10_260, "abc300_c", "TLE"),
		submit(10_500, "abc300_b", "AC"),
		submit(10_900, "abc300_c", "AC"),
		submit(11_000, "abc300_d", "WA"),
	]);
	expect(solves).toEqual([
		{letter: "A", elapsed: 76, wrong: 0},
		{letter: "B", elapsed: 500, wrong: 0},
		{letter: "C", elapsed: 900, wrong: 2},
	]);
});

test("コンパイルエラー、ジャッジ中、AC した後の提出は、誤答に数えない", () => {
	const {solves} = recordOf(contest, [
		submit(10_010, "abc300_a", "CE"),
		submit(10_020, "abc300_a", "IE"),
		submit(10_030, "abc300_a", "WJ"),
		submit(10_040, "abc300_a", "RE"),
		submit(10_050, "abc300_a", "AC"),
		submit(10_060, "abc300_a", "WA"),
		submit(10_070, "abc300_a", "AC"),
	]);
	expect(solves).toEqual([{letter: "A", elapsed: 50, wrong: 1}]);
});

test("開始の時刻から終了の直前までの、このコンテストへの提出だけを使う", () => {
	const {solves} = recordOf(contest, [
		submit(9_999, "abc300_a", "AC"),
		submit(10_000, "abc300_b", "AC"),
		submit(10_100, "abc300_c", "AC", "abc299"),
		submit(15_999, "abc300_d", "AC"),
		submit(16_000, "abc300_e", "AC"),
	]);
	expect(solves.map(({letter, elapsed}) => [letter, elapsed])).toEqual([["B", 0], ["D", 5_999]]);
});

test("同じ時刻の提出は、提出した順に扱う", () => {
	const first = submit(10_100, "abc300_a", "WA");
	const second = submit(10_100, "abc300_a", "AC");
	expect(recordOf(contest, [second, first]).solves).toEqual([{letter: "A", elapsed: 100, wrong: 1}]);
});
