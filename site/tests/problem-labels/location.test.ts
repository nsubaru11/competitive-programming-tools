import {expect, test} from "bun:test";
import {NO_CONDITIONS, type Conditions} from "../../apps/problem-labels/domain/conditions";
import {createLabelTree} from "../../apps/problem-labels/domain/label";
import {conditionsFrom, hashOf} from "../../apps/problem-labels/ui/location";
import {scopeOf} from "../../apps/problem-labels/domain/scope";
import {entriesOf} from "../../apps/problem-labels/domain/search";
import {LABELS, problemOf, SERIES, solution} from "./sample-data";

const tree = createLabelTree(LABELS);
const scope = scopeOf(entriesOf([..."ABCDEFGH"].map(letter => problemOf(`300 ${letter}`, letter === "H" ? {} : {solutions: [solution(["lca"])]})), SERIES, tree), SERIES);

test("条件を URL に書き、同じ条件に戻す", () => {
	const conditions: Conditions = {labels: ["tree-dp", "union-find"], similar: "abc300_f", text: "a & b", colors: ["green", "cyan"], contests: ["abc", "arc"], letters: ["E", "H"], states: ["unsolved"], first: 200, last: 300, order: "easy"};
	expect(hashOf(conditions)).toBe("#label=tree-dp&label=union-find&similar=abc300_f&q=a+%26+b&color=green&color=cyan&contest=abc&contest=arc&letter=E&letter=H&state=unsolved&from=200&to=300&sort=easy");
	expect(conditionsFrom(hashOf(conditions), tree, scope)).toEqual(conditions);
	expect(hashOf(NO_CONDITIONS)).toBe("");
	expect(conditionsFrom("", tree, scope)).toEqual(NO_CONDITIONS);
});

test("URL の読めない値は捨てる", () => {
	expect(conditionsFrom("#label=none&color=pink&contest=agc&letter=Z&state=tried&from=-1&to=x&sort=random", tree, scope)).toEqual(NO_CONDITIONS);
	// 親子の両方が書いてあれば、後のものだけを残す
	expect(conditionsFrom("#label=tree&label=lca", tree, scope).labels).toEqual(["lca"]);
});

test("似た問題を探すときだけ、近い順を選べる", () => {
	expect(conditionsFrom("#similar=abc300_a", tree, scope)).toEqual({...NO_CONDITIONS, similar: "abc300_a", order: "near"});
	expect(hashOf({similar: "abc300_a", order: "near"})).toBe("#similar=abc300_a");
	expect(hashOf({similar: "abc300_a", order: "new"})).toBe("#similar=abc300_a&sort=new");
	expect(conditionsFrom("#sort=near", tree, scope)).toEqual(NO_CONDITIONS);
	// 無い問題と、ラベルの無い問題は捨てる
	expect(["none", "abc300_h"].map(id => conditionsFrom(`#similar=${id}`, tree, scope))).toEqual([NO_CONDITIONS, NO_CONDITIONS]);
});
