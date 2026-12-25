import {expect, test} from "bun:test";
import {createLabelTree} from "../../apps/problem-labels/domain/label";
import {LABELS} from "./sample-data";

const tree = createLabelTree(LABELS);
const idsOf = (labels: readonly {readonly id: string}[]): readonly string[] => labels.map(({id}) => id);

test("親が2つあるラベルは、どちらの親からもたどれる", () => {
	expect(idsOf(tree.roots)).toEqual(["dp", "graph", "union-find"]);
	expect(idsOf(tree.childrenOf("graph-dp"))).toEqual(["tree-dp"]);
	expect(idsOf(tree.childrenOf("tree"))).toEqual(["tree-dp", "lca"]);
	expect([...tree.lineageOf("tree-dp")].toSorted()).toEqual(["dp", "graph", "graph-dp", "tree", "tree-dp"]);
	expect(tree.pathOf("tree-dp")).toEqual(["動的計画法", "木とグラフの DP"]);
});

test("名前で始まるラベルを、名前や別名に含むラベルより先に並べる", () => {
	expect(idsOf(tree.search("木"))).toEqual(["graph-dp", "tree-dp", "tree"]);
	expect(idsOf(tree.search("DP"))).toEqual(["graph-dp", "tree-dp", "dp"]);
	expect(tree.search(" ")).toEqual([]);
	expect(tree.search("無い名前")).toEqual([]);
});

test("ラベルを探すときは、大文字と小文字、全角と半角、ハイフンの有無を区別しない", () => {
	expect(idsOf(tree.search("ｕｎｉｏｎｆｉｎｄ"))).toEqual(["union-find"]);
	expect(idsOf(tree.search("lca"))).toEqual(["lca"]);
});

test("ラベルを足すと、その先祖と子孫が外れる", () => {
	expect(tree.add(["graph", "union-find"], "lca")).toEqual(["union-find", "lca"]);
	expect(tree.add(["lca", "tree-dp"], "dp")).toEqual(["lca", "dp"]);
	expect(tree.add(["lca"], "tree-dp")).toEqual(["lca", "tree-dp"]);
});
