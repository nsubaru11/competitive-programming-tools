import {expect, test} from "bun:test";
import {NO_CONDITIONS, type Conditions} from "../../apps/problem-labels/domain/conditions";
import {createLabelTree} from "../../apps/problem-labels/domain/label";
import {conditionsFrom, hashOf} from "../../apps/problem-labels/ui/location";
import {LABELS, SERIES} from "./sample-data";

const tree = createLabelTree(LABELS);
const scope = {series: SERIES, letters: [..."ABCDEFGH"].map(letter => ({id: letter, name: letter})), rounds: new Map([["abc", {first: 1, last: 300}]])};

test("条件を URL に書き、同じ条件に戻す", () => {
	const conditions: Conditions = {labels: ["tree-dp", "union-find"], text: "a & b", colors: ["green", "cyan"], contests: ["abc", "arc"], letters: ["E", "H"], first: 200, last: 300, order: "easy"};
	expect(hashOf(conditions)).toBe("#label=tree-dp&label=union-find&q=a+%26+b&color=green&color=cyan&contest=abc&contest=arc&letter=E&letter=H&from=200&to=300&sort=easy");
	expect(conditionsFrom(hashOf(conditions), tree, scope)).toEqual(conditions);
	expect(hashOf(NO_CONDITIONS)).toBe("");
	expect(conditionsFrom("", tree, scope)).toEqual(NO_CONDITIONS);
});

test("URL の読めない値は捨てる", () => {
	expect(conditionsFrom("#label=none&color=pink&contest=agc&letter=Z&from=-1&to=x&sort=random", tree, scope)).toEqual(NO_CONDITIONS);
	// 親子の両方が書いてあれば、後のものだけを残す
	expect(conditionsFrom("#label=tree&label=lca", tree, scope).labels).toEqual(["lca"]);
});
