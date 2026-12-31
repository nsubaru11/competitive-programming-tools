import {expect, test} from "bun:test";
import {NO_CONDITIONS, type Conditions} from "../../apps/problem-atlas/domain/conditions";
import {createLabelTree} from "../../apps/problem-atlas/domain/label";
import {scopeOf} from "../../apps/problem-atlas/domain/scope";
import {countLabels, entriesOf, search, type Entry} from "../../apps/problem-atlas/domain/search";
import {ABC_ONLY, LABELS, problemOf, SERIES, solution} from "./sample-data";

const tree = createLabelTree(LABELS);
const entries = entriesOf([
	problemOf("300 C", {title: "Cross", difficulty: 380, solutions: [solution(["union-find"], 1), solution(["lca"], 2)]}),
	problemOf("300 F", {title: "More Holidays", difficulty: 1500, solutions: [solution(["tree-dp", "union-find"], 3)]}),
	problemOf("300 Ex", {title: "Fibonacci：Revisited"}),
	problemOf("301 A", {title: "Overall Winner", difficulty: 1500, solutions: [solution(["tree-dp"], "pdf")]}),
], ABC_ONLY, tree);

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
	for (const text of ["abc300,f", "abc300、 f", "abc300，f"]) expect(find({text})).toEqual([["300 F"], []]);
	// "" で囲むと、続いた文字として探す
	expect(find({text: 'abc300 "more holidays"'})).toEqual([["300 F"], []]);
	expect(find({text: '"holidays more"'})).toEqual([[], []]);
	expect(find({text: '"more holidays" c'})).toEqual([[], []]);
});

test("英字1文字を含む題名を、そのまま入れても見つかる", () => {
	const titled = entriesOf([
		problemOf("042 D", {title: "Iroha and a Grid"}),
		problemOf("300 A", {title: "Another"}),
		problemOf("490 F", {title: "Last"}),
	], ABC_ONLY, tree);
	const namesIn = (text: string): readonly string[] => namesOf(search(titled, {...NO_CONDITIONS, text}).together);
	expect(namesIn("Iroha and a Grid")).toEqual(["042 D"]);
	expect(namesIn("abc490 f")).toEqual(["490 F"]);
	// 1文字だけなら、記号とみなす
	expect(namesIn("a")).toEqual(["300 A"]);
});

test("ほかのコンテストを加えても、種類で絞り込め、開催の順に並ぶ", () => {
	const mixed = entriesOf([
		problemOf("042 C", {id: "arc058_a", also: [{contest: "arc058", letter: "C"}]}),
		problemOf("arc058 F"),
		problemOf("dp Z"),
		problemOf("300 A"),
		problemOf("arc160 F2"),
		problemOf("300 Ex"),
	], SERIES, tree);
	const namesIn = (conditions: Partial<Conditions>): readonly string[] => search(mixed, {...NO_CONDITIONS, ...conditions}).together.map(({problem: {id}}) => id);
	expect(namesIn({contests: ["arc"], order: "old"})).toEqual(["arc058_a", "arc058_f", "arc160_f2"]);
	expect(namesIn({contests: ["abc"], last: 100})).toEqual(["arc058_a"]);
	// 種類、記号、回の範囲は、同じ場所で当てはまるかを見る
	expect(namesIn({contests: ["abc"], first: 58, last: 58})).toEqual([]);
	// 1回だけのコンテストは、回の範囲では見つからない
	expect(namesIn({contests: ["dp"]})).toEqual(["dp_z"]);
	expect(namesIn({contests: ["dp"], first: 1})).toEqual([]);
	expect(namesIn({letters: ["F"]})).toEqual(["arc160_f2", "arc058_f"]);
	expect(namesIn({text: "arc058 c"})).toEqual(["arc058_a"]);
	expect(namesIn({text: "edpc z"})).toEqual(["dp_z"]);
	// 記号の欄には、回のあるコンテストの記号だけを出す
	expect(scopeOf(mixed, SERIES)).toMatchObject({series: SERIES, letters: [{id: "A", name: "A"}, {id: "C", name: "C"}, {id: "F", name: "F/F2"}, {id: "H", name: "Ex"}], rounds: new Map([["abc", {first: 42, last: 300}], ["arc", {first: 58, last: 160}]])});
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

test("似た問題を、近い順に並べる", () => {
	const problems = entriesOf([
		problemOf("300 A", {difficulty: 1000, solutions: [solution(["lca", "union-find"])]}),
		problemOf("300 B", {difficulty: 1900, solutions: [solution(["union-find", "lca"])]}),
		problemOf("300 C", {difficulty: 1100, solutions: [solution(["tree-dp"]), solution(["lca", "union-find"])]}),
		problemOf("300 D", {difficulty: 1000, solutions: [solution(["lca"])]}),
		problemOf("300 E", {solutions: [solution(["dp"])]}),
		problemOf("300 F"),
	], ABC_ONLY, tree);
	const similarTo = (conditions: Partial<Conditions>): readonly string[] => namesOf(search(problems, {...NO_CONDITIONS, similar: "abc300_a", ...conditions}).together);
	// もとの問題と、共通するラベルが無い問題は出さない。近さが同じなら、難易度が近い順に並べる
	expect(similarTo({order: "near"})).toEqual(["300 C", "300 B", "300 D"]);
	expect(similarTo({order: "hard"})).toEqual(["300 B", "300 C", "300 D"]);
	expect(similarTo({order: "near", letters: ["B", "D"]})).toEqual(["300 B", "300 D"]);
	// もとの問題を変えたら、比べ直す
	expect(similarTo({order: "near", similar: "abc300_d"})).not.toContain("300 D");
	expect(similarTo({order: "near", similar: "none"})).toEqual(namesOf(search(problems, {...NO_CONDITIONS, order: "near"}).together));
	expect(similarTo({order: "near"})).toEqual(["300 C", "300 B", "300 D"]);
});
