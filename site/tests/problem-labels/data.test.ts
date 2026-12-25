import {expect, test} from "bun:test";
import {readData} from "../../apps/problem-labels/data";
import {readLabels, readProblems} from "../../apps/problem-labels/domain/data-reader";
import {editorialsUrl, editorialUrl, problemUrl} from "../../apps/problem-labels/domain/problem";
import {problemOf, solution} from "./sample-data";

const NODES = {
	dp: {name: "動的計画法", heading: true, children: {"tree-dp": {name: "木 DP", aliases: ["二乗の木 DP"], also: ["tree"]}}},
	tree: {name: "木", children: {lca: {name: "最小共通祖先"}}},
};
const read = (...problems: readonly ReturnType<typeof problemOf>[]) => readProblems(problems.map(problem => `${JSON.stringify(problem)}\n`).join(""), readLabels(NODES));

test("サイトに入れるデータに誤りが無い", async () => {
	const {labels, problems} = await readData();
	expect(labels.length).toBeGreaterThan(200);
	expect(problems.length).toBeGreaterThan(3000);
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
	expect(() => read(problemOf("300 F"), problemOf("300 C"))).toThrow("abc300_c is out of order or listed twice");
	expect(() => read(problemOf("300 F"), problemOf("300 F"))).toThrow("out of order or listed twice");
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
