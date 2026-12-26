import {expect, test} from "bun:test";
import {contestOf, type Series} from "../../apps/problem-labels/domain/contest";
import {readLabels, readProblems, readSeries} from "../../apps/problem-labels/domain/data-reader";
import {icpcList} from "../../apps/problem-labels/domain/icpc";
import {createLabelTree} from "../../apps/problem-labels/domain/label";
import {mergeProblems} from "../../apps/problem-labels/domain/problem-list";
import {roundRangeOf, scopeOf} from "../../apps/problem-labels/domain/scope";
import {entriesOf} from "../../apps/problem-labels/domain/search";
import {siteOf} from "../../apps/problem-labels/domain/site";
import {LABELS, problemOf, SERIES, solution} from "./sample-data";

const ICPC: Series = {id: "icpc-domestic", name: "ICPC 国内予選", short: "ICPC", site: "icpc"};
const BOTH = [...SERIES, ICPC];
const aojContest = (year: number, ...ids: readonly string[]) => ({year, days: [{problems: ids.map(id => ({id, name: `Name ${id}`}))}]});

test("対応範囲から、短い名前とサイトを読む", () => {
	expect(readSeries({"icpc-domestic": {name: "ICPC 国内予選", short: "ICPC", site: "icpc"}})).toEqual([ICPC]);
	expect(contestOf("icpc-domestic2025", BOTH)).toEqual({series: ICPC, round: 2025, name: "ICPC2025"});
	expect(() => readSeries({x: {name: "X", site: "toString"}})).toThrow("Unknown site of contest series x: toString");
	expect(() => readSeries({x: {name: "X", short: ""}})).toThrow("Invalid short name of contest series x");
});

test("問題は AOJ、出典は審判団の講評を指す", () => {
	const site = siteOf(ICPC);
	const [withCommentary, without] = [problemOf("icpc-domestic2025 A", {id: "1681"}), problemOf("icpc-domestic2013 A", {id: "1186"})];
	expect(site.problemUrl(withCommentary)).toBe("https://onlinejudge.u-aizu.ac.jp/problems/1681");
	expect(site.sourcesUrl(withCommentary)).toBe("https://storage.googleapis.com/files.icpc.jp/domestic2025/commentary.pdf");
	expect(site.sourcesUrl(without)).toBeUndefined();
});

test("サイトに合わない出典と、無い年の講評を見つける", () => {
	const read = (problem: ReturnType<typeof problemOf>) => readProblems(JSON.stringify(problem), BOTH, readLabels({lca: {name: "最小共通祖先"}}));
	expect(read(problemOf("icpc-domestic2025 A", {solutions: [solution(["lca"], "commentary"), solution(["lca"])]}))).toHaveLength(1);
	expect(() => read(problemOf("icpc-domestic2013 A", {solutions: [solution(["lca"], "commentary")]}))).toThrow("has an invalid editorial: commentary");
	expect(() => read(problemOf("icpc-domestic2025 A", {solutions: [solution(["lca"], 1)]}))).toThrow("has an invalid editorial: 1");
	expect(() => read(problemOf("300 F", {solutions: [solution(["lca"], "commentary")]}))).toThrow("abc300_f has an invalid editorial: commentary");
});

test("AOJ の一覧から、年と公式の順の記号を付け、付けてある題名は残す", () => {
	const list = icpcList(ICPC.id, [aojContest(2014, "1192", "1193"), aojContest(2000, "1109", "1110")], new Map([["1192", "税率変更"]]));
	const abc = {id: "abc010", start_epoch_second: Date.parse("2014-07-12T21:00:00+09:00") / 1000};
	const merged = mergeProblems([], BOTH, {
		contests: [abc, ...list.contests],
		pairs: [{contest_id: "abc010", problem_id: "abc010_1", problem_index: "A"}, ...list.pairs],
		names: [{id: "abc010_1", name: "ハンドルネーム"}, ...list.names],
		models: {},
	});
	expect(merged.map(({contest, letter, id, title}) => `${contest} ${letter} ${id} ${title}`)).toEqual([
		"icpc-domestic2000 A 1109 Name 1109",
		"icpc-domestic2000 B 1110 Name 1110",
		// AOJ の一覧から漏れている問題
		"icpc-domestic2000 C 1113 File Compression",
		"icpc-domestic2014 A 1192 税率変更",
		"icpc-domestic2014 B 1193 Name 1193",
		"abc010 A abc010_1 ハンドルネーム",
	]);
	expect(() => icpcList(ICPC.id, [aojContest(2999, "1")], new Map())).toThrow("Add the date of the 2999 contest");
});

test("回の範囲の例は、選んだ種類に合わせる", () => {
	const scope = scopeOf(entriesOf([problemOf("icpc-domestic1998 A"), problemOf("042 A"), problemOf("300 A"), problemOf("dp A"), problemOf("icpc-domestic2025 A")], BOTH, createLabelTree(LABELS)), BOTH);
	expect(roundRangeOf(scope, ["abc"])).toEqual({first: 42, last: 300});
	expect(roundRangeOf(scope, ["icpc-domestic"])).toEqual({first: 1998, last: 2025});
	expect([[], ["dp"]].map(contests => roundRangeOf(scope, contests))).toEqual([{first: 42, last: 2025}, {first: 42, last: 2025}]);
});
