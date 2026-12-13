/** 入力の文字列と、形式に沿った木の相互変換と、制約の検査。 */

import {evaluate} from "./expression";
import {type GraphRule, isLiteral, type Item, type Rule, scalarsOf, type Spec} from "./spec";

/** 1回分のクエリ。type は types の番号。 */
export type Query = {type: number; nodes: Node[]};

/** 1つの項目の値。line と array は1行、それ以外は行の並び、cases と queries は回ごとの値。 */
export type Node = {values: string[]} | {rows: string[][]} | {cases: Node[][]} | {queries: Query[]};

export type Env = Record<string, number>;

export function isPrime(value: number): boolean {
	if (value < 2) return false;
	for (let divisor = 2; divisor * divisor <= value; divisor++) {
		if (value % divisor === 0) return false;
	}
	return true;
}

export function serialize(items: readonly Item[], nodes: readonly Node[]): string {
	const lines: string[] = [];
	const walk = (list: readonly Item[], values: readonly Node[]) => {
		list.forEach((item, i) => {
			const node = values[i]!;
			if ("cases" in node) {
				for (const body of node.cases) walk((item as {body: Item[]}).body, body);
			} else if ("queries" in node) {
				for (const query of node.queries) walk((item as {types: Item[][]}).types[query.type]!, query.nodes);
			} else if ("rows" in node) {
				const separator = "grid" in item && !item.spaced ? "" : " ";
				for (const row of node.rows) lines.push(row.join(separator));
			} else lines.push(node.values.join(" "));
		});
	};
	walk(items, nodes);
	return lines.join("\n") + "\n";
}

class Mismatch extends Error {}

const fail = (reason: string): never => {
	throw new Mismatch(reason);
};

function number(expression: string, env: Env, what: string): number {
	const value = evaluate(expression, env);
	return !Number.isNaN(value) ? value : fail(`cannot evaluate ${what}: ${expression}`);
}

function checkValue(spec: Spec, name: string, text: string, env: Env): void {
	if (spec.rules.some((rule) => rule.kind === "permutation" && rule.name === name)) {
		if (!/^\d+$/.test(text)) fail(`${name}: not an integer: ${text}`);
		return;
	}
	const variable = spec.variables[name] ?? fail(`no constraint for ${name}`);
	if (variable.charset) {
		if ([...text].some((character) => !variable.charset!.includes(character))) fail(`${name}: unexpected character in ${text}`);
		if (variable.length === undefined) return;
		const max = number(variable.length, env, `length of ${name}`);
		const min = variable.minLength === undefined ? max : number(variable.minLength, env, `length of ${name}`);
		if (text.length < min || text.length > max) fail(`${name}: length ${text.length} is not in ${min}..${max}`);
		return;
	}
	if (variable.choices) {
		if (!variable.choices.includes(text)) fail(`${name}: ${text} is not one of ${variable.choices.join(", ")}`);
		return;
	}
	const value = Number(text);
	const min = number(variable.min ?? "", env, `minimum of ${name}`);
	const max = number(variable.max ?? "", env, `maximum of ${name}`);
	if (!/^-?\d+$/.test(text) || value < min || value > max) fail(`${name}=${text} is not in ${min}..${max}`);
	if (variable.prime && !isPrime(value)) fail(`${name}=${text} is not a prime`);
}

function checkSequence(spec: Spec, name: string, values: readonly string[]): void {
	for (const rule of spec.rules) {
		if (rule.kind === "once" && rule.name === name && values.filter((value) => value === rule.value).length !== 1) fail(`${name}: ${rule.value} must appear exactly once`);
		if (!("name" in rule) || rule.name !== name) continue;
		if (rule.kind === "permutation" && values.map(Number).sort((a, b) => a - b).some((value, i) => value !== i + 1)) fail(`${name}: not a permutation`);
		if (rule.kind === "distinct" && new Set(values).size !== values.length) fail(`${name}: duplicated values`);
		if (rule.kind === "sorted" && values.some((value, i) => i > 0 && (rule.strict ? Number(values[i - 1]) >= Number(value) : Number(values[i - 1]) > Number(value)))) {
			fail(`${name}: not sorted`);
		}
	}
}

function checkPairs(rules: readonly Rule[], names: readonly string[], rows: readonly string[][]): void {
	for (const rule of rules) {
		if (rule.kind !== "distinctPairs") continue;
		const left = names.indexOf(rule.left);
		const right = names.indexOf(rule.right);
		if (left < 0 || right < 0) continue;
		const keys = rows.map((row) => rule.unordered ? [row[left], row[right]].sort().join(" ") : `${row[left]} ${row[right]}`);
		if (new Set(keys).size !== rows.length) fail(`(${rule.left}, ${rule.right}) is duplicated`);
	}
}

function checkRelations(rules: readonly Rule[], names: readonly string[], row: readonly string[]): void {
	for (const rule of rules) {
		if (rule.kind !== "relation") continue;
		const left = names.indexOf(rule.left);
		const right = names.indexOf(rule.right);
		if (left < 0 || right < 0) continue;
		const a = Number(row[left]);
		const b = Number(row[right]);
		if (rule.op === "!=" ? a === b : rule.op === "<" ? a >= b : a > b) fail(`${rule.left} ${rule.op} ${rule.right} does not hold`);
	}
}

/** 頂点の番号の範囲。辺の端の変数の下限から上限まで(0 始まりもある)。 */
export function vertexRange(spec: Spec, rule: GraphRule, env: Env): {first: number; count: number} {
	const first = number(spec.variables[rule.u]?.min ?? "1", env, "the first vertex");
	const last = number(spec.variables[rule.u]?.max ?? "", env, "the last vertex");
	return {first, count: last - first + 1};
}

function checkGraph(spec: Spec, rule: GraphRule, u: readonly string[], v: readonly string[], env: Env): void {
	const keys = u.map((a, i) => [a, v[i]!].sort().join("-"));
	if (rule.simple && (new Set(keys).size !== keys.length || u.some((a, i) => a === v[i]))) fail("the graph is not simple");
	if (!rule.connected && !rule.tree) return;
	const {first, count: vertices} = vertexRange(spec, rule, env);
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

/**
 * 入力を形式に沿って読み、制約を検査する。合わなければ理由を返す。
 * 公式のサンプルは正しい入力なので、ここで合わないときは読み取りの誤り。
 */
export function parseInput(spec: Spec, text: string): {nodes: Node[]} | {error: string} {
	const lines = text.replace(/\r/g, "").split("\n").map((line) => line.trim()).filter(Boolean);
	let at = 0;
	const env: Env = {};
	const totals = new Map<string, number>();
	const sequences = new Map<string, string[]>();
	const next = () => lines[at++] ?? fail("the input ends too early");
	/** 範囲に添字を使う制約("1 <= A_i <= i")のために、要素の番号を置く。 */
	const element = (name: string, value: string, index: number, column?: number) => {
		env.i = index;
		if (column !== undefined) env.j = column;
		checkValue(spec, name, value, env);
		delete env.i;
		delete env.j;
	};
	const addTotal = (name: string, values: readonly string[]) => {
		if (!spec.rules.some((rule) => rule.kind === "sum" && rule.name === name)) return;
		// 文字列は長さを足す
		for (const value of values) totals.set(name, (totals.get(name) ?? 0) + (spec.variables[name]?.charset ? value.length : Number(value)));
	};
	const tokens = () => next().split(/\s+/);

	/** 行の先頭の変数と定数を読む。 */
	const scalars = (names: readonly string[], values: readonly string[]) => {
		names.forEach((name, i) => {
			if (isLiteral(name)) return;
			env[name] = Number(values[i]);
			env[`|${name}|`] = values[i]!.length;
		});
		names.forEach((name, i) => {
			if (isLiteral(name)) {
				if (values[i] !== name) fail(`expected ${name}, got ${values[i]}`);
				return;
			}
			checkValue(spec, name, values[i]!, env);
			sequences.set(name, [values[i]!]);
			addTotal(name, [values[i]!]);
		});
		checkRelations(spec.rules, names, values);
	};

	const walk = (items: readonly Item[]): Node[] => items.map((item): Node => {
		if ("line" in item) {
			const values = tokens();
			if (values.length !== item.line.length) fail(`expected ${item.line.join(" ")}, got: ${values.join(" ")}`);
			scalars(item.line, values);
			return {values};
		}
		if ("cases" in item) {
			const count = number(item.cases, env, "the number of test cases");
			return {cases: Array.from({length: count}, () => walk(item.body))};
		}
		if ("queries" in item) {
			const count = number(item.queries, env, "the number of queries");
			return {queries: Array.from({length: count}, (): Query => {
				const head = lines[at]?.split(/\s+/)[0];
				const type = item.types.findIndex((body) => scalarsOf(body[0])[0] === head);
				if (type < 0) fail(`unknown query: ${lines[at] ?? "(end of input)"}`);
				return {type, nodes: walk(item.types[type]!)};
			})};
		}
		if ("array" in item) {
			const prefix = item.prefix ?? [];
			// 配列だけの行は、長さが 0 なら空の行
			const line = prefix.length > 0 || number(item.length, env, `length of ${item.array}`) !== 0 ? tokens() : (at++, []);
			if (line.length < prefix.length) fail(`expected ${prefix.join(" ")} before ${item.array}`);
			scalars(prefix, line);
			const length = number(item.length, env, `length of ${item.array}`);
			const values = line.slice(prefix.length);
			if (values.length !== length) fail(`${item.array}: expected ${length} values, got ${values.length}`);
			values.forEach((value, i) => element(item.array, value, i + (item.start ?? 1)));
			for (const rule of spec.rules) {
				if (rule.kind !== "element" || rule.name !== item.array) continue;
				const value = values[evaluate(rule.index, env) - (item.start ?? 1)];
				if (value !== undefined && (value === rule.value) !== (rule.op === "=")) fail(`${item.array}_${rule.index} ${rule.op} ${rule.value} does not hold`);
			}
			addTotal(item.array, values);
			checkSequence(spec, item.array, values);
			sequences.set(item.array, values);
			return {values: line};
		}
		if ("grid" in item) {
			const height = number(item.height, env, `height of ${item.grid}`);
			const width = number(item.width, env, `width of ${item.grid}`);
			const rows = Array.from({length: height}, () => item.spaced ? tokens() : [...next()]);
			rows.forEach((row, r) => {
				if (row.length !== width) fail(`${item.grid}: expected width ${width}, got ${row.length}`);
				row.forEach((value, c) => element(item.grid, value, r + 1, c + 1));
			});
			checkSequence(spec, item.grid, rows.flat());
			return {rows};
		}
		if ("triangle" in item) {
			const size = number(item.size, env, `size of ${item.triangle}`);
			const rows = Array.from({length: item.shape === "lower" ? size : size - 1}, (_, i) => {
				const row = tokens();
				const width = item.shape === "lower" ? i + 1 : size - 1 - i;
				if (row.length !== width) fail(`${item.triangle}: expected ${width} values, got ${row.length}`);
				row.forEach((value) => checkValue(spec, item.triangle, value, env));
				return row;
			});
			return {rows};
		}
		const count = number(item.count, env, "the number of lines");
		const rows = Array.from({length: count}, (_, r) => {
			const row = tokens();
			if (row.length !== item.rows.length) fail(`expected ${item.rows.join(" ")}, got: ${row.join(" ")}`);
			item.rows.forEach((name, i) => {
				env[name] = Number(row[i]);
				element(name, row[i]!, r + 1);
			});
			checkRelations(spec.rules, item.rows, row);
			return row;
		});
		checkPairs(spec.rules, item.rows, rows);
		item.rows.forEach((name, i) => {
			const column = rows.map((row) => row[i]!);
			checkSequence(spec, name, column);
			sequences.set(name, column);
			addTotal(name, column);
		});
		for (const rule of spec.rules) {
			if (rule.kind !== "graph" || !item.rows.includes(rule.u)) continue;
			checkGraph(spec, rule, rows.map((row) => row[item.rows.indexOf(rule.u)]!), rows.map((row) => row[item.rows.indexOf(rule.v)]!), env);
		}
		return {rows};
	});

	try {
		const nodes = walk(spec.input);
		if (at < lines.length) fail("the input has extra lines");
		for (const rule of spec.rules) {
			if (rule.kind === "product") {
				const value = number(rule.expr, env, "a product");
				if (value > number(rule.max, env, "a product") || rule.min !== undefined && value < number(rule.min, env, "a product")) fail(`${rule.expr} is out of range`);
			} else if (rule.kind === "sum") {
				if ((totals.get(rule.name) ?? 0) > number(rule.max, env, "a sum")) fail(`the sum of ${rule.name} is too large`);
			} else if (rule.kind === "sameLength") {
				const left = sequences.get(rule.left)?.[0];
				const right = sequences.get(rule.right)?.[0];
				if (left?.length !== right?.length) fail(`${rule.left} and ${rule.right} differ in length`);
			}
		}
		return {nodes};
	} catch (error) {
		if (error instanceof Mismatch) return {error: error.message};
		throw error;
	}
}
