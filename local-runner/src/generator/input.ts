/** 入力の文字列と、形式に沿った木の相互変換。 */
import {checkGraph, checkRelations, checkScope, checkSequence, checkSum, checkValue, fail, Mismatch, number} from "./checks";
import {unsupportedRules} from "./ruleSupport";
import {isLiteral, type Item, scalarsOf, type Spec} from "./spec";

/** 1回分のクエリ。type は types の番号。 */
export type Query = {type: number; nodes: Node[]};

/** 1つの項目の値。line と array は1行、それ以外は行の並び、cases と queries は回ごとの値。 */
export type Node = {values: string[]} | {rows: string[][]} | {cases: Node[][]} | {queries: Query[]};

export type Env = Record<string, number>;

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
			} else lines.push(node.values.join("array" in item && item.packed ? "" : " "));
		});
	};
	walk(items, nodes);
	return lines.join("\n") + "\n";
}

/**
 * 入力を形式に沿って読み、制約を検査する。合わなければ理由を返す。
 * 公式のサンプルは正しい入力なので、ここで合わないときは読み取りの誤り。
 */
export function parseInput(spec: Spec, text: string): {nodes: Node[]} | {error: string} {
	const [unsupported] = unsupportedRules(spec);
	if (unsupported) return {error: unsupported};
	const lines = text.replace(/\r/g, "").split("\n").map((line) => line.trim()).filter(Boolean);
	let at = 0;
	const env: Env = {};
	const totals = new Map<string, number>();
	const next = () => lines[at++] ?? fail("the input ends too early");
	const tokens = () => next().split(/\s+/);
	const walk = (items: readonly Item[], env: Env): Node[] => {
		const sequences = new Map<string, string[]>();
		const localTotals = new Map<string, number>();
		const record = (name: string, values: string[]) => {
			sequences.set(name, values);
			if (!spec.rules.some((rule) => rule.kind === "sum" && (rule.name === name || rule.others?.includes(name)))) return;
			const total = values.reduce((sum, value) => sum + (spec.variables[name]?.charset ? value.length : Number(value)), 0);
			localTotals.set(name, total);
			totals.set(name, (totals.get(name) ?? 0) + total);
		};
		const scalars = (names: readonly string[], values: readonly string[]) => {
			names.forEach((name, i) => {
				if (isLiteral(name)) return;
				env[name] = Number(values[i]);
				env[`|${name}|`] = values[i]!.length;
			});
			names.forEach((name, i) => {
				const value = values[i]!;
				if (isLiteral(name)) {
					if (value !== name) fail(`expected ${name}, got ${value}`);
					return;
				}
				checkValue(spec, name, value, env);
				if (spec.rules.some((rule) => rule.kind === "once" && rule.name === name)) {
					checkSequence(spec, name, [...value], env);
				}
				record(name, [value]);
			});
			checkRelations(spec.rules, names, values);
		};

		const nodes = items.map((item): Node => {
			if ("line" in item) {
				const values = tokens();
				if (values.length !== item.line.length) fail(`expected ${item.line.join(" ")}, got: ${values.join(" ")}`);
				scalars(item.line, values);
				return {values};
			}
			if ("cases" in item) {
				const count = number(item.cases, env, "the number of test cases");
				return {cases: Array.from({length: count}, () => walk(item.body, {...env}))};
			}
			if ("queries" in item) {
				const count = number(item.queries, env, "the number of queries");
				return {
					queries: Array.from({length: count}, (_, k): Query => {
						const head = lines[at]?.split(/\s+/)[0];
						const type = item.types.findIndex((body) => scalarsOf(body[0])[0] === head);
						if (type < 0) fail(`unknown query: ${lines[at] ?? "(end of input)"}`);
						return {type, nodes: walk(item.types[type]!, {...env, i: k + (item.start ?? 1)})};
					})
				};
			}
			if ("array" in item) {
				const prefix = item.prefix ?? [];
				const empty = prefix.length === 0 && number(item.length, env, `length of ${item.array}`) === 0;
				const line = empty ? [] : item.packed ? [...next()] : tokens();
				if (line.length < prefix.length) fail(`expected ${prefix.join(" ")} before ${item.array}`);
				scalars(prefix, line);
				const length = number(item.length, env, `length of ${item.array}`);
				const values = line.slice(prefix.length);
				if (values.length !== length) fail(`${item.array}: expected ${length} values, got ${values.length}`);
				if (item.reverse) values.reverse();
				values.forEach((value, i) => checkValue(spec, item.array, value, {...env, i: i + (item.start ?? 1)}));
				checkSequence(spec, item.array, values, env, item.start);
				record(item.array, values);
				return {values: line};
			}
			if ("grid" in item) {
				const height = number(item.height, env, `height of ${item.grid}`);
				const width = number(item.width, env, `width of ${item.grid}`);
				const rows = Array.from({length: height}, () => width === 0 ? [] : item.spaced ? tokens() : [...next()]);
				rows.forEach((row, r) => {
					if (row.length !== width) fail(`${item.grid}: expected width ${width}, got ${row.length}`);
					row.forEach((value, c) => checkValue(spec, item.grid, value, {...env, i: r + 1, j: c + 1}));
				});
				const values = rows.flat();
				checkSequence(spec, item.grid, values, env);
				record(item.grid, values);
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
				record(item.triangle, rows.flat());
				return {rows};
			}
			const count = number(item.count, env, "the number of lines");
			const start = item.start ?? 1;
			const flat = item.rows.every((name) => name === item.rows[0]);
			const rows = Array.from({length: count}, (_, r) => {
				const row = tokens();
				if (row.length !== item.rows.length) fail(`expected ${item.rows.join(" ")}, got: ${row.join(" ")}`);
				const local = {...env};
				item.rows.forEach((name, i) => local[name] = Number(row[i]));
				item.rows.forEach((name, i) => {
					local.i = start + (flat ? r * row.length + i : r);
					checkValue(spec, name, row[i]!, local);
				});
				checkRelations(spec.rules, item.rows, row);
				return row;
			});
			item.rows.forEach((name, i) => {
				if (flat && i > 0) return;
				const values = flat ? rows.flat() : rows.map((row) => row[i]!);
				checkSequence(spec, name, values, env, start);
				record(name, values);
			});
			for (const rule of spec.rules) {
				if (rule.kind !== "graph" || !item.rows.includes(rule.u)) continue;
				checkGraph(spec, rule, sequences.get(rule.u)!, sequences.get(rule.v)!, env);
			}
			return {rows};
		});
		checkScope(spec, sequences, env);
		for (const rule of spec.rules) {
			if (rule.kind === "sum" && rule.perCase && sequences.has(rule.name)) checkSum(rule, localTotals, env);
		}
		return nodes;
	};

	try {
		const nodes = walk(spec.input, env);
		if (at < lines.length) fail("the input has extra lines");
		for (const rule of spec.rules) {
			if (rule.kind === "sum" && !rule.perCase) checkSum(rule, totals, env);
		}
		return {nodes};
	} catch (error) {
		if (error instanceof Mismatch) return {error: error.message};
		throw error;
	}
}
