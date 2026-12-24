/** 形式と制約から、小さい入力を作る。同じシードからは同じ入力になる。 */

import {AppError} from "@cp-tools/shared";
import {evaluate} from "./expression";
import {type Env, type Node, parseInput, serialize} from "./input";
import {unsupportedRules} from "./ruleSupport";
import {type GraphRule, isLiteral, type Item, type Spec} from "./spec";
import {ATTEMPTS, Random, Retry, sizeCaps, valueGenerator} from "./values";

function once(spec: Spec, random: Random, caps: ReadonlyMap<string, number>, items = spec.input, env: Env = {}): Node[] {
	const {value, sequence} = valueGenerator(spec, random, caps, env);

	/** u <= v や l < r のような関係は、同じ行の値を入れ替えて合わせる。 */
	const order = (names: readonly string[], values: string[]): string[] => {
		for (const rule of spec.rules) {
			if (rule.kind !== "relation" || rule.op === "!=") continue;
			const left = names.indexOf(rule.left);
			const right = names.indexOf(rule.right);
			if (left >= 0 && right >= 0 && Number(values[left]) > Number(values[right])) [values[left], values[right]] = [values[right]!, values[left]!];
		}
		return values;
	};

	/** 入れ替えても合わない（同じ値になった）行は作り直す。 */
	const holds = (names: readonly string[], values: readonly string[]) => spec.rules.every(rule => {
		if (rule.kind !== "relation") return true;
		const left = names.indexOf(rule.left);
		const right = names.indexOf(rule.right);
		return left < 0 || right < 0 || rule.op === "<=" || values[left] !== values[right];
	});

	const line = (names: readonly string[]): string[] => {
		for (let tries = 0; tries < 50; tries++) {
			const values = order(names, draw(names));
			if (!holds(names, values)) continue;
			names.forEach((name, i) => env[name] = Number(values[i]));
			return values;
		}
		throw new Retry();
	};

	/** 1行の変数は、範囲がほかの変数で決まるものを後にする。 */
	const draw = (names: readonly string[]): string[] => {
		const result: string[] = [];
		const pending = names.map((_, i) => i);
		while (pending.length > 0) {
			const at = pending.findIndex(i => {
				const variable = spec.variables[names[i]!];
				return !variable || variable.charset !== undefined || variable.choices !== undefined
					|| Number.isFinite(evaluate(variable.min ?? "", env)) && Number.isFinite(evaluate(variable.max ?? "", env));
			});
			const index = pending.splice(Math.max(at, 0), 1)[0]!;
			const name = names[index]!;
			const text = value(name);
			result[index] = text;
			env[name] = Number(text);
			env[`|${name}|`] = text.length;
			order(names, result).forEach((v, i) => {
				if (v !== undefined && !isLiteral(names[i]!)) env[names[i]!] = Number(v);
			});
		}
		return result;
	};

	const edges = (rule: GraphRule, count: number): [number, number][] => {
		const first = evaluate(spec.variables[rule.u]?.min ?? "1", env);
		const vertices = evaluate(spec.variables[rule.u]?.max ?? "", env) - first + 1;
		if (!Number.isFinite(vertices) || vertices < 1) throw new AppError("input", `Cannot decide the number of vertices from the range of ${rule.u}.`);
		const result: [number, number][] = [];
		if (rule.tree || rule.connected) {
			if (count < vertices - 1) throw new Retry();
			const label = random.shuffle(Array.from({length: vertices}, (_, i) => i + first));
			for (let i = 1; i < vertices; i++) result.push([label[random.int(0, i - 1)]!, label[i]!]);
		}
		for (let tries = 0; result.length < count && tries < ATTEMPTS; tries++) {
			const a = random.int(first, first + vertices - 1);
			const b = random.int(first, first + vertices - 1);
			if (rule.simple && (a === b || result.some(([x, y]) => x === a && y === b || x === b && y === a))) continue;
			result.push([a, b]);
		}
		if (result.length !== count) throw new Retry();
		const ordered = spec.rules.some(candidate => candidate.kind === "relation" && candidate.left === rule.u && candidate.right === rule.v);
		return random.shuffle(result.map(([a, b]) => ordered && a > b || !ordered && random.next() < 0.5 ? [b, a] : [a, b]));
	};

	return items.map((item): Node => {
		if ("line" in item) return {values: line(item.line)};
		if ("cases" in item) return {cases: Array.from({length: evaluate(item.cases, env)}, () => once(spec, random, caps, item.body, {...env}))};
		if ("queries" in item) return {
			queries: Array.from({length: evaluate(item.queries, env)}, (_, k) => {
				const i = k + (item.start ?? 1);
				const type = random.int(0, item.types.length - 1);
				return {type, nodes: once(spec, random, caps, item.types[type]!, {...env, i})};
			})
		};
		if ("array" in item) {
			const prefix = line(item.prefix ?? []);
			const values = sequence(item.array, evaluate(item.length, env), item.start);
			if (item.reverse) values.reverse();
			return {values: [...prefix, ...values]};
		}
		if ("grid" in item) {
			const height = evaluate(item.height, env);
			const width = evaluate(item.width, env);
			// 「ちょうど1回」はグリッド全体の条件なので、まとめて作ってから行に分ける
			const cells = sequence(item.grid, height * width);
			return {rows: Array.from({length: height}, (_, r) => cells.slice(r * width, (r + 1) * width))};
		}
		if ("triangle" in item) {
			const size = evaluate(item.size, env);
			return {rows: Array.from({length: item.shape === "lower" ? size : size - 1}, (_, i) => sequence(item.triangle, item.shape === "lower" ? i + 1 : size - 1 - i))};
		}
		const count = evaluate(item.count, env);
		if (item.rows.length > 1 && item.rows.every(name => name === item.rows[0])) {
			const width = item.rows.length;
			const values = sequence(item.rows[0]!, count * width, item.start);
			return {rows: Array.from({length: count}, (_, i) => values.slice(i * width, (i + 1) * width))};
		}
		const graph = spec.rules.find((rule): rule is GraphRule => rule.kind === "graph" && item.rows.includes(rule.u));
		const pairs = graph ? edges(graph, count) : [];
		// 列どうしに条件が無ければ1行ずつ作る。同じ行の値で範囲が決まる（"Y < P"）
		const perColumn = graph !== undefined || spec.rules.some(rule => "name" in rule && item.rows.includes(rule.name));
		if (!perColumn) {
			const rows = Array.from({length: count}, (_, r) => {
				for (const name of item.rows) delete env[name];
				env.i = r + (item.start ?? 1);
				return line(item.rows);
			});
			delete env.i;
			return {rows};
		}
		const columns = item.rows.map(name => graph && (name === graph.u || name === graph.v) ? [] : sequence(name, count, item.start));
		return {
			rows: Array.from({length: count}, (_, r) => {
				const row = item.rows.map((name, c) => graph && name === graph.u ? String(pairs[r]![0]) : graph && name === graph.v ? String(pairs[r]![1]) : columns[c]![r]!);
				return order(item.rows, row);
			})
		};
	});
}

export function generateInput(spec: Spec, seed: number): string {
	const reasonNotReady = spec.unreflected[0] ?? unsupportedRules(spec)[0];
	if (reasonNotReady) throw new AppError("input", reasonNotReady);
	const caps = sizeCaps(spec);
	let reason = "";
	for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
		let nodes: Node[];
		try {
			nodes = once(spec, new Random(Math.imul(seed, 1000003) + attempt), caps);
		} catch (error) {
			if (error instanceof Retry || error instanceof RangeError) continue;
			throw error;
		}
		const text = serialize(spec.input, nodes);
		const checked = parseInput(spec, text);
		if (!("error" in checked)) return text;
		reason = checked.error;
	}
	throw new AppError("input", `Could not generate an input that satisfies the constraints${reason ? ` (last reason: ${reason})` : ""}.`);
}
