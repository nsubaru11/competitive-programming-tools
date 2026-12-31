import {expect, test} from "bun:test";
import {readData} from "../../apps/problem-atlas/data";
import {editorialsUrl, editorialUrl, problemUrl} from "../../apps/problem-atlas/domain/atcoder";
import {contestOf} from "../../apps/problem-atlas/domain/contest";
import {readLabels, readProblems, readSeries} from "../../apps/problem-atlas/domain/data-reader";
import {placesOf} from "../../apps/problem-atlas/domain/problem";
import {problemOf, SERIES, solution} from "./sample-data";

const NODES = {
	dp: {name: "動的計画法", heading: true, children: {"tree-dp": {name: "木 DP", aliases: ["二乗の木 DP"], also: ["tree"]}}},
	tree: {name: "木", children: {lca: {name: "最小共通祖先"}}},
};
const read = (...problems: readonly ReturnType<typeof problemOf>[]) => readProblems(problems.map(problem => `${JSON.stringify(problem)}\n`).join(""), SERIES, readLabels(NODES));

test("サイトに入れるデータに誤りが無い", async () => {
	const {series, labels, problems} = await readData();
	expect(labels.length).toBeGreaterThan(200);
	const listed = new Set(problems.flatMap(placesOf).map(({contest}) => contestOf(contest, series)!.series.id));
	expect([...listed].toSorted()).toEqual(series.map(({id}) => id).toSorted());
});

test("コンテストの ID を、種類と回の番号に分ける", () => {
	const [abc, , dp] = readSeries({abc: {name: "ABC"}, arc: {name: "ARC"}, dp: {name: "EDPC"}}) as [typeof SERIES[number], unknown, typeof SERIES[number]];
	expect(contestOf("abc042", SERIES)).toEqual({series: abc, round: 42, name: "ABC042"});
	// 1回だけのコンテストには、回の番号が無い
	expect(contestOf("dp", SERIES)).toEqual({series: dp, round: null, name: "EDPC"});
	expect(["agc001", "abc", "xabc042", "abc042x"].map(id => contestOf(id, SERIES.slice(1)))).toEqual([undefined, undefined, undefined, undefined]);
	expect(() => readSeries({abc: {}})).toThrow("Contest series abc needs a name");
});

test("字下げの親と、ほかの親をつなぐ", () => {
	const {labels, headings} = readLabels(NODES);
	expect(labels.map(({id, parents}) => [id, parents])).toEqual([["dp", []], ["tree-dp", ["dp", "tree"]], ["tree", []], ["lca", ["tree"]]]);
	expect([...headings]).toEqual(["dp"]);
});

test("ラベルの一覧の誤りを見つける", () => {
	expect(() => readLabels({dp: {name: "動的計画法", alias: []}})).toThrow("Unknown field in label dp: alias");
	expect(() => readLabels({DP: {name: "動的計画法"}})).toThrow("Invalid label id: DP");
	expect(() => readLabels({dp: {name: "木"}, tree: {name: "木"}})).toThrow("Duplicate label name: 木");
	expect(() => readLabels({dp: {name: "動的計画法", also: ["none"]}})).toThrow("Unknown parent of label dp: none");
	expect(() => readLabels({dp: {name: "動的計画法", also: ["tree-dp"], children: {"tree-dp": {name: "木 DP"}}}})).toThrow("is its own ancestor");
});

test("問題に付けたラベルの誤りを見つける", () => {
	expect(read(problemOf("300 F", {solutions: [solution(["tree-dp"], 1, "pdf")]}))).toHaveLength(1);
	expect(() => read(problemOf("300 F", {solutions: [solution(["none"])]}))).toThrow("abc300_f has an unknown label: none");
	expect(() => read(problemOf("300 F", {solutions: [solution(["dp"])]}))).toThrow("only a heading: dp");
	expect(() => read(problemOf("300 F", {solutions: [solution(["tree", "lca"])]}))).toThrow("both a label and its descendant: tree");
	expect(() => read(problemOf("300 F", {solutions: [solution([])]}))).toThrow("a solution without labels");
});

test("解説に無い解法だけに、出どころと説明を書く", () => {
	const own = solution(["lca"]);
	expect(read(problemOf("300 F", {solutions: [own, {...own, by: "author"}]}))).toHaveLength(1);
	const {by: _by, ...withoutBy} = own;
	for (const wrong of [withoutBy, {...own, note: ""}, {...own, by: "someone" as "ai"}]) expect(() => read(problemOf("300 F", {solutions: [wrong]}))).toThrow("abc300_f needs by and note");
	expect(() => read(problemOf("300 F", {solutions: [{...solution(["lca"], 1), note: "説明"}]}))).toThrow("abc300_f has by or note");
});

test("対応範囲に無いコンテストと、並びの誤りを見つける", () => {
	expect(read(problemOf("dp A"), problemOf("300 F"), problemOf("300 Ex"), problemOf("arc160 F"), problemOf("arc160 F2"), problemOf("301 A"))).toHaveLength(6);
	expect(() => read(problemOf("agc001 A"))).toThrow("agc001_a is in a contest out of scope: agc001");
	expect(() => read(problemOf("042 C", {also: [{contest: "agc001", letter: "C"}]}))).toThrow("abc042_c is in a contest out of scope: agc001");
	expect(() => read(problemOf("300 F"), problemOf("300 C"))).toThrow("abc300_c is out of order or listed twice");
	expect(() => read(problemOf("300 F"), problemOf("300 F"))).toThrow("out of order or listed twice");
	expect(() => read(problemOf("301 A"), problemOf("300 A"))).toThrow("abc300_a is out of order");
	// 1つのコンテストの問題は、離れた場所に分けて書けない
	expect(() => read(problemOf("300 A"), problemOf("arc160 A"), problemOf("300 B"))).toThrow("abc300_b is out of order");
	// 2つのコンテストに共通の問題は、1行にまとめる
	expect(() => read(problemOf("042 C", {id: "arc058_a"}), problemOf("arc058 C", {id: "arc058_a"}))).toThrow("arc058_a is out of order or listed twice");
});

test("問題と解説の URL を作る", () => {
	const page = problemOf("300 F", {solutions: [solution(["lca"], 6274)]});
	expect([problemUrl(page), editorialsUrl(page), editorialUrl(page, 6274)]).toEqual([
		"https://atcoder.jp/contests/abc300/tasks/abc300_f",
		"https://atcoder.jp/contests/abc300/tasks/abc300_f/editorial",
		"https://atcoder.jp/contests/abc300/editorial/6274",
	]);
	// PDF の解説は、問題ごとの解説の一覧に載らない
	const pdf = problemOf("042 C", {solutions: [solution(["lca"], "pdf")]});
	expect([editorialsUrl(pdf), editorialUrl(pdf, "pdf")]).toEqual(["https://atcoder.jp/contests/abc042/editorial", "https://atcoder.jp/contests/abc042/editorial"]);
});
