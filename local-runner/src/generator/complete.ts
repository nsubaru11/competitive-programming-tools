/** 文を読んだ後に、書かれていない範囲と条件を、入力の形式から補う。 */

import {variableOf} from "./constraints";
import {baseName, evaluate} from "./expression";
import {flatItems, inputNames, scalarsOf, type Spec} from "./spec";

/**
 * 辺の数が頂点の数より1つ少ない辺の一覧は、木として作る。
 * 木ではない入力も許される問題でも、木はその条件を破らない。
 */
export function assumeTree(spec: Spec, statement: string): void {
	if (spec.rules.some((rule) => rule.kind === "graph") || !/木|tree/i.test(statement)) return;
	const env = Object.fromEntries(flatItems(spec.input).flatMap(scalarsOf).map((name) => [name, 10]));
	for (const item of flatItems(spec.input)) {
		if (!("rows" in item) || item.rows.length < 2) continue;
		const [u, v] = item.rows as [string, string];
		const [from, to] = [spec.variables[u], spec.variables[v]];
		if (!from?.min || !from.max || from.min !== to?.min || from.max !== to.max) continue;
		const vertices = evaluate(from.max, env) - evaluate(from.min, env) + 1;
		if (evaluate(item.count, env) !== vertices - 1) continue;
		spec.rules.push({kind: "graph", u, v, tree: true, simple: true, connected: true});
		return;
	}
}

/** 二部グラフと明記されていれば、単純性は左右の頂点の組が重複しないことを表す。 */
export function reflectBipartite(spec: Spec, statement: string): void {
	// 「二部グラフかどうか判定する」のように、求める性質として出てくる場合は除く。
	if (!/二部グラフ[^。\n]{0,40}が与えられ|(?:is a|given (?:a|an)) (?:simple )?bipartite graph/i.test(statement)) return;
	spec.rules = spec.rules.map((rule) => {
		if (rule.kind !== "graph") return rule;
		if (rule.tree || rule.connected) {
			spec.unreflected.push("cannot check connectivity across the two parts of a bipartite graph");
			return rule;
		}
		if (!rule.simple) return rule;
		return {kind: "distinctPairs", left: rule.u, right: rule.v};
	});
}

/**
 * 大小関係は、同じ行の値なら作るときに合わせる。別の行の値との関係は、後に作る方の範囲にする。
 * 範囲にできないもの(行番号との関係、並びどうしの関係)は、読めなかったことにする。
 */
export function placeRelations(spec: Spec): void {
	const items = flatItems(spec.input);
	const rowsOfValues = items.map((item) => "rows" in item ? item.rows : scalarsOf(item));
	const order = inputNames(spec.input);
	const scalars = new Set(items.flatMap(scalarsOf));
	spec.rules = spec.rules.filter((rule) => {
		if (rule.kind !== "relation" || rowsOfValues.some((names) => names.includes(rule.left) && names.includes(rule.right))) return true;
		const [left, right] = [order.indexOf(rule.left), order.indexOf(rule.right)];
		const [earlier, later] = left < right ? [rule.left, rule.right] : [rule.right, rule.left];
		if (rule.op === "!=" || left < 0 || right < 0 || !scalars.has(earlier)) {
			spec.unreflected.push(`unread: ${rule.left} ${rule.op} ${rule.right}`);
			return false;
		}
		const variable = spec.variables[later] ??= {};
		const upper = later === rule.left;
		const key = upper ? "max" : "min";
		// 文字列との関係("K < |S|")は、長さと比べる
		const value = spec.variables[earlier]?.charset ? `|${earlier}|` : earlier;
		const bound = rule.op === "<" ? `(${value})${upper ? "-" : "+"}1` : value;
		const current = variable[key];
		if (current !== bound) variable[key] = current === undefined ? bound : `${upper ? "min" : "max"}(${current}, ${bound})`;
		return false;
	});
}

/** 積の上限にしか現れない変数の範囲を、1 から上限までにする。 */
export function fillProductRanges(spec: Spec, names: ReadonlySet<string>): void {
	for (const rule of spec.rules) {
		if (rule.kind !== "product") continue;
		for (const name of rule.expr.match(/[A-Za-z](_(\{[^}]*\}|\w+))?/g)?.map(baseName) ?? []) {
			if (!names.has(name)) continue;
			const variable = variableOf(spec, name);
			variable.min ??= "1";
			variable.max ??= rule.max;
		}
	}
}

/** "1 <= L_i" と総和の上限だけがある値は、総和の上限まで。 */
export function fillSumRanges(spec: Spec): void {
	for (const rule of spec.rules) {
		if (rule.kind !== "sum") continue;
		for (const name of [rule.name, ...rule.others ?? []]) {
			const variable = spec.variables[name];
			if (variable && variable.min !== undefined && !variable.charset) variable.max ??= rule.max;
			if (variable?.charset && variable.minLength !== undefined) variable.length ??= rule.max;
		}
	}
}

/** 個数に使う変数は、下限が書かれていなければ 1 にする("n <= 100" だけの問題)。 */
export function fillCountMinimums(spec: Spec): void {
	for (const item of flatItems(spec.input)) {
		const counts = "array" in item ? [item.length] : "rows" in item ? [item.count] : "grid" in item ? [item.height, item.width]
			: "triangle" in item ? [item.size] : "cases" in item ? [item.cases] : "queries" in item ? [item.queries] : [];
		for (const name of counts) {
			const variable = spec.variables[name];
			if (variable?.max !== undefined) variable.min ??= "1";
		}
	}
}

/** グリッドと三角形の文字は、1マスが1文字。 */
export function fillCellLengths(spec: Spec): void {
	for (const item of flatItems(spec.input)) {
		const variable = "grid" in item ? spec.variables[item.grid] : "triangle" in item ? spec.variables[item.triangle] : undefined;
		if (variable?.charset) variable.length = "1";
	}
}

/** 範囲の分からない変数。 */
export function missingRanges(spec: Spec, names: Iterable<string>): string[] {
	return [...names].filter((name) => {
		if (spec.rules.some((rule) => rule.kind === "permutation" && rule.name === name)) return false;
		const variable = spec.variables[name];
		if (!variable) return true;
		if (variable.charset) return variable.length === undefined && !spec.rules.some((rule) => rule.kind === "sameLength" && rule.right === name);
		return !variable.choices && (variable.min === undefined || variable.max === undefined);
	});
}
