import {expect, test} from "bun:test";
import {NO_CONDITIONS, type Conditions} from "../../apps/problem-labels/domain/conditions";
import {createLabelTree} from "../../apps/problem-labels/domain/label";
import {conditionsFrom, hashOf} from "../../apps/problem-labels/ui/location";
import {LABELS} from "./sample-data";

const tree = createLabelTree(LABELS);

test("条件を URL に書き、同じ条件に戻す", () => {
	const conditions: Conditions = {labels: ["tree-dp", "union-find"], text: "a & b", colors: ["green", "cyan"], letters: ["E", "H"], first: 200, last: 300, order: "easy"};
	expect(hashOf(conditions)).toBe("#label=tree-dp&label=union-find&q=a+%26+b&color=green&color=cyan&letter=E&letter=H&from=200&to=300&sort=easy");
	expect(conditionsFrom(hashOf(conditions), tree)).toEqual(conditions);
	expect(hashOf(NO_CONDITIONS)).toBe("");
	expect(conditionsFrom("", tree)).toEqual(NO_CONDITIONS);
});

test("URL の読めない値は捨てる", () => {
	expect(conditionsFrom("#label=none&color=pink&letter=Z&from=-1&to=x&sort=random", tree)).toEqual(NO_CONDITIONS);
	// 親子の両方が書いてあれば、後のものだけを残す
	expect(conditionsFrom("#label=tree&label=lca", tree).labels).toEqual(["lca"]);
});
