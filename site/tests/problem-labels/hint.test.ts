import {expect, test} from "bun:test";
import {hintsOf} from "../../apps/problem-labels/domain/hint";
import {createLabelTree} from "../../apps/problem-labels/domain/label";
import {LABELS} from "./sample-data";

const tree = createLabelTree(LABELS);
const hints = (id: string, selected: readonly string[] = []): readonly string[] => hintsOf(id, selected, tree);

test("ラベルを、分野から1段ずつ細かくする", () => {
	expect(hints("lca")).toEqual(["graph", "tree", "lca"]);
	expect(hints("tree-dp")).toEqual(["dp", "graph-dp", "tree-dp"]);
	expect(hints("union-find")).toEqual(["union-find"]);
});

test("選んだラベルの下にあるラベルは、選んだラベルから始める", () => {
	expect(hints("lca", ["tree"])).toEqual(["tree", "lca"]);
	expect(hints("lca", ["lca"])).toEqual(["lca"]);
	// 親が2つあれば、選んだラベルのほうをたどる
	expect(hints("tree-dp", ["graph"])).toEqual(["graph", "tree", "tree-dp"]);
	expect(hints("lca", ["union-find"])).toEqual(["graph", "tree", "lca"]);
});
