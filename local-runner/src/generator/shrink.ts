/** 反例を、制約を保ったまま小さくする。 */

import {evaluate} from "./expression";
import {type Env, type Node, parseInput, type Query, serialize} from "./input";
import {flatItems, type GraphRule, isLiteral, type Item, scalarsOf, type Spec} from "./spec";

const NAME = /^[A-Za-z]+$/;

const clone = (nodes: Node[]) => structuredClone(nodes);

/** ある場所(全体か、1回分のテストケースやクエリ)の項目と値。 */
type Scope = {items: readonly Item[]; nodes: Node[]};

function scopes(spec: Spec, nodes: Node[]): Scope[] {
	const result: Scope[] = [{items: spec.input, nodes}];
	spec.input.forEach((item, i) => {
		const node = nodes[i]!;
		if ("cases" in item && "cases" in node) for (const body of node.cases) result.push({items: item.body, nodes: body});
		if ("queries" in item && "queries" in node) for (const query of node.queries) result.push({items: item.types[query.type]!, nodes: query.nodes});
	});
	return result;
}

/** 変数が書かれた行の場所。 */
function findScalar(scope: Scope, name: string): {values: string[]; at: number} | null {
	for (let i = 0; i < scope.items.length; i++) {
		const at = scalarsOf(scope.items[i]).indexOf(name);
		const node = scope.nodes[i]!;
		if (at >= 0 && "values" in node) return {values: node.values, at};
	}
	return null;
}

function scalarEnv(scope: Scope): Env {
	const env: Env = {};
	scope.items.forEach((item, i) => {
		const node = scope.nodes[i]!;
		if ("values" in node) scalarsOf(item).forEach((name, k) => {
			if (!isLiteral(name)) env[name] = Number(node.values[k]);
		});
	});
	return env;
}

/** テストケースかクエリを1回分取り除く候補。 */
function* withoutCase(spec: Spec, nodes: Node[]): Generator<Node[]> {
	for (const [i, item] of spec.input.entries()) {
		const node = nodes[i]!;
		const length = "cases" in node ? node.cases.length : "queries" in node ? node.queries.length : 0;
		const name = "cases" in item ? item.cases : "queries" in item ? item.queries : "";
		if (length < 2) continue;
		for (let k = 0; k < length; k++) {
			const copy = clone(nodes);
			const target = copy[i] as {cases?: Node[][]; queries?: Query[]};
			(target.cases ?? target.queries)!.splice(k, 1);
			const count = findScalar({items: spec.input, nodes: copy}, name);
			if (!count) continue;
			count.values[count.at] = String(length - 1);
			yield copy;
		}
	}
}

/** 長さや個数の変数を1つ減らし、対応する要素を取り除く候補。 */
function* withoutElement(spec: Spec, nodes: Node[]): Generator<Node[]> {
	const graph = spec.rules.find((rule): rule is GraphRule => rule.kind === "graph");
	const vertexName = graph ? spec.variables[graph.u]?.max : undefined;
	for (const [s, scope] of scopes(spec, nodes).entries()) {
		const env = scalarEnv(scope);
		// 単独の数や数字だけの文字列を、取り除ける要素の個数として使わない。
		const sizes = new Set<string>();
		for (const item of scope.items) {
			if ("array" in item) sizes.add(item.length);
			if ("rows" in item) sizes.add(item.count);
			if ("grid" in item) {
				sizes.add(item.height);
				sizes.add(item.width);
			}
			for (const name of scalarsOf(item)) {
				const variable = spec.variables[name];
				if (variable?.charset && variable.length && variable.minLength === undefined) sizes.add(variable.length);
			}
		}
		if (graph && vertexName && (graph.tree || graph.connected)) sizes.add(vertexName);
		for (const name of sizes) {
			const size = env[name]!;
			if (spec.variables[name]?.charset || !Number.isSafeInteger(size) || size < 1) continue;
			for (let index = size - 1; index >= 0; index--) {
				const copy = clone(nodes);
				const target = scopes(spec, copy)[s]!;
				const scalar = findScalar(target, name)!;
				if (name === vertexName && graph && spec.variables[graph.u]?.min === "1") {
					if (!removeVertex(target, graph, index + 1, spec)) continue;
				} else if (!removeIndex(spec, target, name, index)) continue;
				scalar.values[scalar.at] = String(size - 1);
				yield copy;
			}
		}
	}
}

/** name の長さを持つ項目から、index 番目を取り除く。該当する項目が無ければ false。 */
function removeIndex(spec: Spec, scope: Scope, name: string, index: number): boolean {
	let removed = false;
	scope.items.forEach((item, i) => {
		const node = scope.nodes[i]!;
		if ("array" in item && item.length === name && "values" in node) {
			const at = item.prefix?.length ?? 0;
			const [value] = node.values.splice(item.reverse ? node.values.length - 1 - index : at + index, 1);
			if (spec.rules.some((rule) => rule.kind === "permutation" && rule.name === item.array)) {
				node.values.forEach((other, k) => {
					if (k >= at && Number(other) > Number(value)) node.values[k] = String(Number(other) - 1);
				});
			}
			removed = true;
		} else if ("rows" in item && item.count === name && "rows" in node) {
			node.rows.splice(index, 1);
			removed = true;
		} else if ("grid" in item && "rows" in node) {
			if (item.height === name) {
				node.rows.splice(index, 1);
				removed = true;
			}
			if (item.width === name) {
				node.rows.forEach((row) => row.splice(index, 1));
				removed = true;
			}
		} else if ("line" in item && "values" in node) {
			item.line.forEach((variable, k) => {
				const definition = spec.variables[variable];
				if (definition?.charset && definition.length === name && definition.minLength === undefined) {
					node.values[k] = node.values[k]!.slice(0, index) + node.values[k]!.slice(index + 1);
					removed = true;
				}
			});
		}
	});
	return removed;
}

/** 頂点と、その頂点を使う辺を取り除き、番号を詰める。辺の個数の変数も合わせる。 */
function removeVertex(scope: Scope, graph: GraphRule, vertex: number, spec: Spec): boolean {
	let removed = false;
	for (const [i, item] of scope.items.entries()) {
		const node = scope.nodes[i]!;
		if (!("rows" in item) || !("rows" in node) || !item.rows.includes(graph.u)) continue;
		const u = item.rows.indexOf(graph.u);
		const v = item.rows.indexOf(graph.v);
		const degree = node.rows.filter((row) => Number(row[u]) === vertex || Number(row[v]) === vertex).length;
		// 木は、葉を取り除くときだけ木のまま
		if (graph.tree && degree > 1) return false;
		node.rows = node.rows.filter((row) => Number(row[u]) !== vertex && Number(row[v]) !== vertex);
		for (const row of node.rows) {
			for (const column of [u, v]) {
				if (Number(row[column]) > vertex) row[column] = String(Number(row[column]) - 1);
			}
		}
		if (NAME.test(item.count)) {
			const count = findScalar(scope, item.count);
			if (count) count.values[count.at] = String(node.rows.length);
		}
		removed = true;
	}
	// 頂点ごとの配列も詰める
	const name = spec.variables[graph.u]?.max ?? "";
	scope.items.forEach((item, i) => {
		const node = scope.nodes[i]!;
		if ("array" in item && item.length === name && "values" in node) node.values.splice((item.prefix?.length ?? 0) + vertex - 1, 1);
	});
	return removed;
}

type Slot = {values: string[]; at: number; name: string; env: Env};

/** 小さくできる値の場所。長さや個数の変数と、定数は含めない。 */
function slots(items: readonly Item[], nodes: Node[], sizes: ReadonlySet<string>, env: Env): Slot[] {
	return items.flatMap((item, i): Slot[] => {
		const node = nodes[i]!;
		if ("cases" in item && "cases" in node) return node.cases.flatMap((body) => slots(item.body, body, sizes, {...env}));
		if ("queries" in item && "queries" in node) return node.queries.flatMap((query) => slots(item.types[query.type]!, query.nodes, sizes, {...env}));
		if ("values" in node) {
			const scalars = scalarsOf(item);
			scalars.forEach((name, k) => env[name] = Number(node.values[k]));
			return node.values.flatMap((_, k) => {
				const name = k < scalars.length ? scalars[k]! : (item as {array: string}).array;
				return k < scalars.length && (isLiteral(name) || sizes.has(name)) ? [] : [{values: node.values, at: k, name, env}];
			});
		}
		if (!("rows" in node)) return [];
		return node.rows.flatMap((row) => row.map((_, k) => ({
			values: row, at: k, env,
			name: "rows" in item ? item.rows[k]! : "grid" in item ? item.grid : (item as {triangle: string}).triangle,
		})));
	});
}

/** 値を小さくする候補。数は下限、半分、1 小さい値の順。文字は最初の文字にする。 */
function* smallerValue(spec: Spec, nodes: Node[]): Generator<Node[]> {
	const sizes = new Set(flatItems(spec.input).flatMap((item) =>
		"array" in item ? [item.length] : "rows" in item ? [item.count] : "grid" in item ? [item.height, item.width]
			: "cases" in item ? [item.cases] : "queries" in item ? [item.queries] : "triangle" in item ? [item.size] : []));
	const count = slots(spec.input, nodes, sizes, {}).length;
	for (let i = 0; i < count; i++) {
		const current = slots(spec.input, nodes, sizes, {})[i]!;
		const variable = spec.variables[current.name];
		const text = current.values[current.at]!;
		let candidates: string[];
		if (variable?.charset) candidates = [variable.charset[0]!.repeat(text.length)];
		else if (variable?.choices) candidates = [variable.choices[0]!];
		else {
			const min = evaluate(variable?.min ?? "1", current.env);
			const value = Number(text);
			const floor = Number.isFinite(min) ? Math.max(min, 0) : 0;
			candidates = [floor, Math.trunc((value + floor) / 2), value - Math.sign(value)].filter((x) => Math.abs(x) < Math.abs(value)).map(String);
		}
		for (const candidate of new Set(candidates)) {
			if (candidate === text) continue;
			const copy = clone(nodes);
			const slot = slots(spec.input, copy, sizes, {})[i]!;
			slot.values[slot.at] = candidate;
			yield copy;
		}
	}
}

/**
 * fails が true のままになる変更を繰り返す。maxRuns は fails を呼ぶ回数の上限。
 * 形式や制約に合わない候補は、実行せずに捨てる。
 */
export async function shrinkInput(spec: Spec, input: string, fails: (input: string) => Promise<boolean>, maxRuns = 300): Promise<string> {
	const seen = new Set([input]);
	for (let best = input, runs = 0; ;) {
		const parsed = parseInput(spec, best);
		if ("error" in parsed) return best;
		let improved = false;
		search:
			for (const candidates of [withoutCase, withoutElement, smallerValue]) {
				for (const nodes of candidates(spec, parsed.nodes)) {
					const text = serialize(spec.input, nodes);
					if (seen.has(text)) continue;
					seen.add(text);
					if ("error" in parseInput(spec, text)) continue;
					if (runs++ >= maxRuns) return best;
					if (await fails(text)) {
						best = text;
						improved = true;
						break search;
					}
				}
			}
		if (!improved) return best;
	}
}
