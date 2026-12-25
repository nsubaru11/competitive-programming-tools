import {expect, test} from "bun:test";
import {NO_CONDITIONS, type Conditions} from "../../apps/problem-labels/domain/conditions";
import {createLabelTree} from "../../apps/problem-labels/domain/label";
import {countLabels, entryOf, search, type Entry} from "../../apps/problem-labels/domain/search";
import {LABELS, problemOf, solution} from "./sample-data";

const tree = createLabelTree(LABELS);
const entries = [
	problemOf("300 C", {title: "Cross", difficulty: 380, solutions: [solution(["union-find"], 1), solution(["lca"], 2)]}),
	problemOf("300 F", {title: "More Holidays", difficulty: 1500, solutions: [solution(["tree-dp", "union-find"], 3)]}),
	problemOf("300 Ex", {title: "Fibonacci：Revisited"}),
	problemOf("301 A", {title: "Overall Winner", difficulty: 1500, solutions: [solution(["tree-dp"], "pdf")]}),
].map(problem => entryOf(problem, tree));

const namesOf = (found: readonly Entry[]): readonly string[] => found.map(({problem: {contest, letter}}) => `${contest.slice(3)} ${letter}`);
const find = (conditions: Partial<Conditions>): readonly (readonly string[])[] => {
	const {together, apart} = search(entries, {...NO_CONDITIONS, ...conditions});
	return [namesOf(together), namesOf(apart)];
};

test("上のラベルを選ぶと、その下のラベルの問題も見つかる", () => {
	expect(find({labels: ["graph"]})).toEqual([["301 A", "300 C", "300 F"], []]);
	expect(find({labels: ["tree-dp"]})).toEqual([["301 A", "300 F"], []]);
});

test("1つの解法にラベルがそろう問題と、別々の解法に分かれている問題を分ける", () => {
	expect(find({labels: ["tree", "union-find"]})).toEqual([["300 F"], ["300 C"]]);
	expect(find({labels: ["lca", "tree-dp"]})).toEqual([[], []]);
});

test("題名、回、記号の言葉をすべて含む問題を探す", () => {
	expect(find({text: "abc300 f"})).toEqual([["300 F"], []]);
	expect(find({text: "３００　ＨＯＬＩＤＡＹＳ"})).toEqual([["300 F"], []]);
	// 1文字は記号とみなすので、題名に c を含むだけの問題は出さない
	expect(find({text: "c"})).toEqual([["300 C"], []]);
	expect(find({text: "h"})).toEqual([["300 Ex"], []]);
});

test("難易度、記号、回の範囲で絞り込む", () => {
	expect(find({colors: ["gray", "blue"]})).toEqual([["300 C"], []]);
	expect(find({letters: ["A", "H"]})).toEqual([["301 A", "300 Ex"], []]);
	expect(find({first: 301})).toEqual([["301 A"], []]);
	expect(find({last: 300, letters: ["C"]})).toEqual([["300 C"], []]);
});

test("難易度が分からない問題は、やさしい順でも難しい順でも最後に並べる", () => {
	expect(find({})[0]).toEqual(["301 A", "300 C", "300 F", "300 Ex"]);
	expect(find({order: "old"})[0]).toEqual(["300 C", "300 F", "300 Ex", "301 A"]);
	expect(find({order: "easy"})[0]).toEqual(["300 C", "301 A", "300 F", "300 Ex"]);
	expect(find({order: "hard"})[0]).toEqual(["301 A", "300 F", "300 C", "300 Ex"]);
});

test("ラベルごとに、下のラベルを含めた問題の数を数える", () => {
	const counts = countLabels(entries);
	expect(["dp", "graph", "lca", "union-find"].map(id => counts.get(id))).toEqual([2, 3, 1, 2]);
	expect(counts.has("none")).toBeFalse();
});
