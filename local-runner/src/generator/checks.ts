/** 入力の値、並び、テストケースごとの制約を検査する。 */
import {evaluate} from "./expression";
import type {Env} from "./input";
import {productNames} from "./ruleSupport";
import type {GraphRule, Rule, Spec} from "./spec";

/** 試し割りを行える上限。これを超えた値は未検査のまま合格にしない。 */
export const PRIME_LIMIT = 1e14;

export function isPrime(value: number): boolean {
	if (value < 2 || value > PRIME_LIMIT) return false;
	for (let divisor = 2; divisor * divisor <= value; divisor++) {
		if (value % divisor === 0) return false;
	}
	return true;
}

export class Mismatch extends Error {}

export const fail = (reason: string): never => {
	throw new Mismatch(reason);
};

export function number(expression: string, env: Env, what: string, sequences?: Sequences): number {
	const value = evaluate(expression, env, sequences);
	return Number.isFinite(value) ? value : fail(`cannot evaluate ${what}: ${expression}`);
}

export function checkValue(spec: Spec, name: string, text: string, env: Env): void {
	const permutation = spec.rules.some(rule => rule.kind === "permutation" && rule.name === name);
	const variable = spec.variables[name] ?? (permutation ? {} : fail(`no constraint for ${name}`));
	if (variable.choices && !variable.choices.includes(text)) fail(`${name}: invalid choice: ${text}`);
	if (variable.charset) {
		if ([...text].some(character => !variable.charset!.includes(character))) fail(`${name}: unexpected character in ${text}`);
		if (variable.length === undefined) return;
		const max = number(variable.length, env, `length of ${name}`);
		const min = variable.minLength === undefined ? max : number(variable.minLength, env, `length of ${name}`);
		if (text.length < min || text.length > max) fail(`${name}: length ${text.length} is not in ${min}..${max}`);
		return;
	}
	if (variable.choices && !variable.prime && variable.min === undefined && variable.max === undefined && !permutation) return;
	const value = Number(text);
	const optional = permutation || variable.choices;
	const min = optional && !variable.min ? -Infinity : number(variable.min ?? "", env, `minimum of ${name}`);
	const max = optional && !variable.max ? Infinity : number(variable.max ?? "", env, `maximum of ${name}`);
	if (!/^-?\d+$/.test(text) || !Number.isSafeInteger(value)) fail(`${name}=${text} is not a safe integer`);
	if (value < min || value > max) fail(`${name}=${text} is not in ${min}..${max}`);
	if (variable.prime && !isPrime(value)) fail(`${name}=${text} could not be verified as prime`);
}

export function checkSequence(spec: Spec, name: string, values: readonly string[], env: Env, start = 1): void {
	for (const rule of spec.rules) {
		if (rule.kind === "element" && rule.name === name) {
			const value = values[number(rule.index, env, "element index") - start];
			if (value === undefined || (value === rule.value) !== (rule.op === "=")) fail(`${name}_${rule.index} ${rule.op} ${rule.value} does not hold`);
		}
		if (rule.kind === "once" && rule.name === name && values.filter(value => value === rule.value).length !== 1) fail(`${name}: ${rule.value} must appear exactly once`);
		if (!("name" in rule) || rule.name !== name) continue;
		const first = spec.variables[name]?.min === "0" ? 0 : 1;
		if (rule.kind === "permutation" && values.map(Number).sort((a, b) => a - b).some((value, i) => value !== i + first)) fail(`${name}: not a permutation`);
		if (rule.kind === "distinct" && new Set(values).size !== values.length) fail(`${name}: duplicated values`);
		if (rule.kind === "sorted" && values.some((value, i) => i > 0 && (rule.strict ? Number(values[i - 1]) >= Number(value) : Number(values[i - 1]) > Number(value)))) {
			fail(`${name}: not sorted`);
		}
	}
}

export function checkRelations(rules: readonly Rule[], names: readonly string[], row: readonly string[]): void {
	for (const rule of rules) {
		if (rule.kind !== "relation") continue;
		const left = names.indexOf(rule.left);
		const right = names.indexOf(rule.right);
		if (left < 0 || right < 0) continue;
		const a = Number(row[left]);
		const b = Number(row[right]);
		const equal = Number.isNaN(a) || Number.isNaN(b) ? row[left] === row[right] : a === b;
		const holds = rule.op === "!=" ? !equal : rule.op === "<" ? a < b : a <= b;
		if (!holds) fail(`${rule.left} ${rule.op} ${rule.right} does not hold`);
	}
}

/** 頂点の番号の範囲。辺の端の変数の下限から上限まで（0 始まりもある）。 */
export function vertexRange(spec: Spec, rule: GraphRule, env: Env): {first: number; count: number} {
	const first = number(spec.variables[rule.u]?.min ?? "1", env, "the first vertex");
	const last = number(spec.variables[rule.u]?.max ?? "", env, "the last vertex");
	return {first, count: last - first + 1};
}

/** 辺の並びが、単純、連結、木の条件を満たすか確かめる。満たさなければ例外を投げる。 */
export function checkGraph(spec: Spec, rule: GraphRule, u: readonly string[], v: readonly string[], env: Env): void {
	const keys = u.map((a, i) => [a, v[i]!].sort().join("-"));
	if (rule.simple && (new Set(keys).size !== keys.length || u.some((a, i) => a === v[i]))) fail("the graph is not simple");
	if (!rule.connected && !rule.tree) return;
	const {first, count: vertices} = vertexRange(spec, rule, env);
	if (u.length < vertices - 1) fail("the graph is not connected");
	const parent = new Map<number, number>();
	const find = (x: number): number => {
		const next = parent.get(x) ?? x;
		if (next === x) return x;
		const root = find(next);
		parent.set(x, root);
		return root;
	};
	u.forEach((a, i) => {
		const x = find(Number(a));
		const y = find(Number(v[i]));
		if (x !== y) parent.set(x, y);
	});
	if (new Set(Array.from({length: vertices}, (_, i) => find(i + first))).size !== 1) fail("the graph is not connected");
	if (rule.tree && u.length !== vertices - 1) fail("the graph is not a tree");
}

type Sequences = Map<string, string[]>;

export function checkSum(rule: Extract<Rule, {kind: "sum"}>, totals: Map<string, number>, env: Env): void {
	const names = [rule.name, ...rule.others ?? []];
	const total = names.reduce((sum, name) => sum + (totals.get(name) ?? 0), 0);
	if (!Number.isSafeInteger(total) || total > number(rule.max, env, "a sum")
		|| rule.min !== undefined && total < number(rule.min, env, "a sum")) fail(`the sum of ${names.join(" + ")} is out of range`);
}

/** 入力全体、各テストケース、各クエリのうち、対象の変数を持つまとまりで検査する。 */
export function checkScope(spec: Spec, sequences: Sequences, env: Env): void {
	for (const rule of spec.rules) {
		if (rule.kind === "product" && productNames(rule).every(name => sequences.has(name))) {
			const value = number(rule.expr, env, "a product", sequences);
			if (!Number.isSafeInteger(value) || value > number(rule.max, env, "a product", sequences)
				|| rule.min !== undefined && value < number(rule.min, env, "a product", sequences)) fail(`${rule.expr} is out of range`);
		} else if (rule.kind === "distinct" && rule.others && sequences.has(rule.name)) {
			const names = [rule.name, ...rule.others];
			const values = names.flatMap(name => sequences.get(name) ?? fail(`missing sequence: ${name}`));
			if (new Set(values).size !== values.length) fail(`${names.join(", ")}: duplicated values`);
		} else if (rule.kind === "sameLength" && sequences.has(rule.left)) {
			if (sequences.get(rule.left)![0]!.length !== sequences.get(rule.right)?.[0]?.length) fail(`${rule.left} and ${rule.right} differ in length`);
		} else if (rule.kind === "distinctPairs" && sequences.has(rule.left)) {
			const a = sequences.get(rule.left)!;
			const b = sequences.get(rule.right) ?? fail(`missing sequence: ${rule.right}`);
			if (a.length !== b.length) fail(`${rule.left} and ${rule.right} differ in length`);
			const keys = a.map((x, i) => rule.unordered ? [x, b[i]!].sort().join(" ") : `${x} ${b[i]}`);
			if (new Set(keys).size !== a.length) fail(`(${rule.left}, ${rule.right}) is duplicated`);
		}
	}
}
