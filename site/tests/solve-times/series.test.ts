import {expect, test} from "bun:test";
import type {ContestRecord} from "../../apps/solve-times/domain/record";
import {formatTime, selectRecords, seriesOf, summarize, type Filter} from "../../apps/solve-times/domain/series";

/** solves は、解いた順の [記号, 開始からの秒数, 誤答の数]。 */
function record(id: string, start: number, rated: boolean, ...solves: readonly (readonly [letter: string, elapsed: number, wrong: number])[]): ContestRecord {
	return {id, start, end: start + 6000, rated, solves: solves.map(([letter, elapsed, wrong]) => ({letter, elapsed, wrong}))};
}

const records = [
	record("abc301", 2000, false, ["A", 76, 0], ["C", 929, 1], ["B", 1000, 0]),
	record("abc300", 1000, true, ["A", 100, 0], ["B", 300, 2]),
	record("abc302", 3000, true),
	record("arc160", 4000, true, ["A", 500, 0]),
	record("abc303", 5000, true, ["B", 200, 0]),
	record("awc0001", 6000, false, ["A", 60, 0]),
];
const all: Filter = {kind: "ABC", ratedOnly: false, recent: null};
const idsOf = (filter: Filter): readonly string[] => selectRecords(records, filter).map(({id}) => id);

test("選んだ種類の、1問以上解いた回を古い順に並べる", () => {
	expect(idsOf(all)).toEqual(["abc300", "abc301", "abc303"]);
	expect(idsOf({...all, kind: "ARC"})).toEqual(["arc160"]);
	expect(idsOf({...all, kind: "AGC"})).toEqual([]);
});

test("Rated の回だけに絞ってから、直近の回を数える", () => {
	expect(idsOf({...all, ratedOnly: true})).toEqual(["abc300", "abc303"]);
	expect(idsOf({...all, recent: 2})).toEqual(["abc301", "abc303"]);
	expect(idsOf({...all, ratedOnly: true, recent: 2})).toEqual(["abc300", "abc303"]);
	expect(idsOf({...all, recent: 100})).toHaveLength(3);
});

test("レートが付かない AWC では、Rated の絞り込みを使わない", () => {
	expect(idsOf({...all, kind: "AWC", ratedOnly: true})).toEqual(["awc0001"]);
});

test("問題ごとに、ラップタイムと AC時刻の並びを作る", () => {
	const series = seriesOf(selectRecords(records, all));
	expect([...series].map(([letter, points]) => [letter, points.map(({order, contest, lap, elapsed, wrong}) => [order, contest.id, lap, elapsed, wrong])])).toEqual([
		["A", [[0, "abc300", 100, 100, 0], [1, "abc301", 76, 76, 0]]],
		// abc301 では C の後に B を解いたので、B のラップは C からの時間になる
		["B", [[0, "abc300", 200, 300, 2], [1, "abc301", 71, 1000, 0], [2, "abc303", 200, 200, 0]]],
		["C", [[1, "abc301", 853, 929, 1]]],
	]);
});

test("最速の回と平均を求める。同じ時間なら、新しい回を最速にする", () => {
	const points = seriesOf(selectRecords(records, all)).get("B")!;
	const lap = summarize(points, "lap");
	expect([lap.best.contest.id, lap.average, lap.count]).toEqual(["abc301", 157, 3]);
	const elapsed = summarize(points, "elapsed");
	expect([elapsed.best.contest.id, elapsed.average]).toEqual(["abc303", 500]);
	expect(summarize([points[0]!, points[2]!], "lap").best.contest.id).toBe("abc303");
});

test("時間の後ろに、誤答の数を括弧で付ける", () => {
	expect(formatTime(653, 3)).toBe("10:53(3)");
	expect(formatTime(653, 0)).toBe("10:53");
	expect(formatTime(653)).toBe("10:53");
});
