/** 入力のどのまとまりで条件を検査できるかを、読み取り時と手編集後に確かめる。 */
import {baseName} from "./expression";
import {flatItems, inputNames, type Item, type Rule, scalarsOf, type Spec} from "./spec";

export function productNames(rule: Extract<Rule, {kind: "product"}>, scalarsOnly = false): string[] {
	return [rule.expr, rule.min, rule.max].flatMap((expr) => {
		if (!expr) return [];
		const source = scalarsOnly ? expr.replace(/(?:min|max)\s*\(\s*[A-Za-z]\s*\)/g, "") : expr;
		return (source.replace(/floor|min|max/g, "").match(/[A-Za-z](_(\{[^}]*\}|\w+))?/g) ?? []).map(baseName);
	});
}

/** 入れ子のケースやクエリは、外側とは別に検査する。 */
function scopeOf(items: Item[]) {
	const names = inputNames(items.filter((item) => !("cases" in item || "queries" in item)));
	return {items, names, scalars: items.flatMap(scalarsOf)};
}

function supports(spec: Spec, rule: Rule, all: Item[], scopes: ReturnType<typeof scopeOf>[]): boolean {
	switch (rule.kind) {
		case "graph": {
			const u = spec.variables[rule.u];
			const v = spec.variables[rule.v];
			// 上限が違うだけでは二部グラフだと判断できない。連結や木の条件を捨てない。
			return !!u && !!v && u.min === v.min && u.max === v.max && rule.u !== rule.v
				&& all.some((item) => "rows" in item && item.rows.includes(rule.u) && item.rows.includes(rule.v));
		}
		case "distinctPairs":
			return scopes.some(({items}) => {
				const sequence = (name: string) => items.find((item) =>
					"array" in item && item.array === name || "rows" in item && item.rows.includes(name));
				const a = sequence(rule.left);
				const b = sequence(rule.right);
				return a && b && (a === b || "array" in a && "array" in b && (a.start ?? 1) === (b.start ?? 1));
			});
		case "relation":
			return all.some((item) => {
				const names = "rows" in item ? item.rows : scalarsOf(item);
				return names.includes(rule.left) && names.includes(rule.right);
			});
		case "sameLength":
			return scopes.some(({scalars}) => scalars.includes(rule.left) && scalars.includes(rule.right));
		case "product": {
			const names = productNames(rule);
			const scalars = productNames(rule, true);
			return names.length > 0 && scopes.some((scope) =>
				names.every((name) => scope.names.includes(name)) && scalars.every((name) => scope.scalars.includes(name)));
		}
		case "sum":
		case "distinct":
			if (rule.kind === "sum" && !rule.perCase) {
				const names = inputNames(spec.input);
				return [rule.name, ...rule.others ?? []].every((name) => names.includes(name));
			}
			// 各ケースの総和も、まとめて相異なる値も、同じまとまりに対象がそろっていることが必要。
			if (rule.kind === "sum" || rule.others) {
				const targets = [rule.name, ...rule.others ?? []];
				return scopes.some(({names}) => targets.every((name) => names.includes(name)));
			}
			break;
		case "once":
			if (!spec.variables[rule.name]?.charset?.includes(rule.value)) return false;
			if (all.some((item) => scalarsOf(item).includes(rule.name))) return true;
			break;
	}
	return all.some((item) => "array" in item && item.array === rule.name
		|| "rows" in item && item.rows.includes(rule.name)
		|| "grid" in item && item.grid === rule.name && rule.kind !== "element");
}

export function unsupportedRules(spec: Spec): string[] {
	const all = flatItems(spec.input);
	const scopes = [spec.input, ...all.flatMap((item) =>
		"cases" in item ? [item.body] : "queries" in item ? item.types : [])].map(scopeOf);
	return spec.rules.filter((rule) => !supports(spec, rule, all, scopes))
		.map((rule) => `cannot apply this rule to the input format: ${JSON.stringify(rule)}`);
}
