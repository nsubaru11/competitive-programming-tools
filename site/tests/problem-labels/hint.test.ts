import {expect, test} from "bun:test";
import {hintOf} from "../../apps/problem-labels/domain/hint";
import {createLabelTree} from "../../apps/problem-labels/domain/label";
import {LABELS} from "./sample-data";

const tree = createLabelTree(LABELS);
const hintsOf = (id: string, selected: readonly string[] = []): readonly string[] => [0, 1, 2, Infinity].map(step => hintOf(id, step, selected, tree));

test("ラベルを、分野から1段ずつ細かくする", () => {
	expect(hintsOf("lca")).toEqual(["graph", "tree", "lca", "lca"]);
	expect(hintsOf("tree-dp")).toEqual(["dp", "graph-dp", "tree-dp", "tree-dp"]);
	expect(hintsOf("union-find")).toEqual(["union-find", "union-find", "union-find", "union-find"]);
});

test("選んだラベルの下にあるラベルは、選んだラベルから始める", () => {
	expect(hintsOf("lca", ["tree"])).toEqual(["tree", "lca", "lca", "lca"]);
	expect(hintsOf("lca", ["lca"])).toEqual(["lca", "lca", "lca", "lca"]);
	// 親が2つあれば、選んだラベルのほうをたどる
	expect(hintsOf("tree-dp", ["graph"])).toEqual(["graph", "tree", "tree-dp", "tree-dp"]);
	expect(hintsOf("lca", ["union-find"])).toEqual(["graph", "tree", "lca", "lca"]);
});
