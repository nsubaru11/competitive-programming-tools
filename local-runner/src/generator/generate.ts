/** 形式と制約から、小さい入力を作る。同じシードからは同じ入力になる。 */

import {evaluate} from "./expression";
import {type Env, isPrime, type Node, parseInput, serialize} from "./input";
import {flatItems, type GraphRule, isLiteral, type Item, type Spec} from "./spec";

/** 反例を読める大きさにする既定の上限。変数の testMax で変えられる。 */
const CAPS = {array: 6, string: 8, rows: 5, grid: 4, cases: 3, value: 10} as const;
const ATTEMPTS = 300;

export class Random {
	private state: number;

	constructor(seed: number) {
		this.state = seed >>> 0;
	}

	next(): number {
		let t = (this.state += 0x6d2b79f5);
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	}

	int(min: number, max: number): number {
		return min + Math.floor(this.next() * (max - min + 1));
	}

	pick<T>(values: readonly T[]): T {
		return values[this.int(0, values.length - 1)]!;
	}

	shuffle<T>(values: T[]): T[] {
		for (let i = values.length - 1; i > 0; i--) {
			const j = this.int(0, i);
			[values[i], values[j]] = [values[j]!, values[i]!];
		}
		return values;
	}
}

/** この試行では条件を満たせないので、別の乱数でやり直す。 */
class Retry extends Error {}

/** 変数が長さや個数として使われる場所に応じた上限。 */
function sizeCaps(spec: Spec): Map<string, number> {
	const caps = new Map<string, number>();
	const note = (expression: string | undefined, cap: number) => {
		for (const name of expression?.match(/[A-Za-z]+/g) ?? []) caps.set(name, Math.min(caps.get(name) ?? Infinity, cap));
	};
	for (const item of flatItems(spec.input)) {
		if ("array" in item) note(item.length, CAPS.array);
		else if ("rows" in item) note(item.count, CAPS.rows);
		else if ("grid" in item) {
			note(item.height, CAPS.grid);
			note(item.width, CAPS.grid);
		} else if ("triangle" in item) note(item.size, CAPS.grid);
		else if ("cases" in item) note(item.cases, CAPS.cases);
		else if ("queries" in item) note(item.queries, CAPS.array);
	}
	for (const variable of Object.values(spec.variables)) {
		if (variable.charset) note(variable.length, CAPS.string);
	}
	return caps;
}

function once(spec: Spec, random: Random, caps: ReadonlyMap<string, number>): Node[] {
	const env: Env = {};
	const lengths = new Map<string, number>();

	const range = (name: string): [number, number] => {
		const variable = spec.variables[name];
		const min = evaluate(variable?.min ?? "", env);
		const max = evaluate(variable?.max ?? "", env);
		if (!Number.isFinite(min) || Number.isNaN(max)) throw new Error(`Cannot decide the range of ${name}: ${variable?.min} .. ${variable?.max}`);
		if (min > max) throw new Retry();
		return [min, max];
	};

	/** テスト用に絞った範囲から選ぶ。負の値があれば 0 の周りにする。 */
	const small = (name: string): [number, number] => {
		const [min, max] = range(name);
		const cap = spec.variables[name]?.testMax ?? caps.get(name) ?? CAPS.value;
		if (min < 0 && spec.variables[name]?.testMax === undefined) {
			const half = Math.ceil(cap / 2);
			const low = Math.max(min, -half);
			const high = Math.min(max, half);
			if (low <= high) return [low, high];
		}
		return [min, Math.min(max, Math.max(min, cap))];
	};

	const word = (name: string): string => {
		const variable = spec.variables[name]!;
		const same = spec.rules.find((rule) => rule.kind === "sameLength" && rule.right === name) as {left: string} | undefined;
		let length = same ? lengths.get(same.left) : undefined;
		if (length === undefined) {
			const max = evaluate(variable.length ?? "", env);
			if (!Number.isFinite(max)) throw new Error(`Cannot decide the length of ${name}: ${variable.length}`);
			if (variable.minLength === undefined) length = max;
			else {
				const min = evaluate(variable.minLength, env);
				length = random.int(min, Math.min(max, Math.max(min, variable.testMax ?? CAPS.string)));
			}
		}
		lengths.set(name, length);
		return Array.from({length}, () => random.pick([...variable.charset!])).join("");
	};

	const value = (name: string): string => {
		if (isLiteral(name)) return name;
		const variable = spec.variables[name] ?? {};
		if (variable.charset) return word(name);
		if (variable.choices) return random.pick(variable.choices);
		const [min, max] = small(name);
		if (variable.prime) {
			const primes = Array.from({length: max - min + 1}, (_, i) => min + i).filter(isPrime);
			if (primes.length === 0) throw new Retry();
			return String(random.pick(primes));
		}
		return String(random.int(min, max));
	};

	/** 範囲に添字を使う制約のために、要素の番号を置いて値を作る。 */
	const element = (name: string, index: number): string => {
		env.i = index;
		const text = value(name);
		delete env.i;
		return text;
	};

	const sequence = (name: string, length: number, start = 1): string[] => {
		if (spec.rules.some((rule) => rule.kind === "permutation" && rule.name === name)) {
			return random.shuffle(Array.from({length}, (_, i) => String(i + 1)));
		}
		const sorted = spec.rules.find((rule) => rule.kind === "sorted" && rule.name === name) as {strict: boolean} | undefined;
		const distinct = sorted?.strict || spec.rules.some((rule) => rule.kind === "distinct" && rule.name === name);
		const variable = spec.variables[name];
		const once = spec.rules.filter((rule) => rule.kind === "once" && rule.name === name) as Array<{value: string}>;
		if (once.length > 0) return placeOnce(name, length, once.map((rule) => rule.value));
		if (!distinct && !sorted) return Array.from({length}, (_, i) => element(name, i + start));
		if (variable?.charset || variable?.choices) {
			const values = new Set<string>();
			for (let tries = 0; values.size < length && tries < ATTEMPTS; tries++) values.add(value(name));
			if (values.size < length) throw new Retry();
			return [...values];
		}
		const [min, max] = range(name);
		const [low, high] = small(name);
		const top = Math.min(max, Math.max(high, low + (distinct ? length * 2 : 0)));
		const values: number[] = [];
		for (let tries = 0; values.length < length && tries < ATTEMPTS; tries++) {
			const candidate = random.int(Math.max(min, low), top);
			if (!distinct || !values.includes(candidate)) values.push(candidate);
		}
		if (values.length < length) throw new Retry();
		if (sorted) values.sort((a, b) => a - b);
		return values.map(String);
	};

	/** 1回だけ現れる値を別々の場所に置き、残りはほかの文字にする。 */
	const placeOnce = (name: string, length: number, specials: readonly string[]): string[] => {
		const others = [...spec.variables[name]?.charset ?? ""].filter((character) => !specials.includes(character));
		if (length < specials.length || others.length === 0) throw new Retry();
		const values = Array.from({length}, () => random.pick(others));
		const places = random.shuffle(Array.from({length}, (_, i) => i));
		specials.forEach((special, i) => values[places[i]!] = special);
		return values;
	};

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

	/** 入れ替えても合わない(同じ値になった)行は作り直す。 */
	const holds = (names: readonly string[], values: readonly string[]) => spec.rules.every((rule) => {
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
		const result = new Map<string, string>();
		const pending = [...names];
		for (let round = 0; pending.length > 0; round++) {
			const at = pending.findIndex((name) => {
				const variable = spec.variables[name];
				return !variable || variable.charset !== undefined || variable.choices !== undefined
					|| Number.isFinite(evaluate(variable.min ?? "", env)) && Number.isFinite(evaluate(variable.max ?? "", env));
			});
			const name = pending.splice(Math.max(at, 0), 1)[0]!;
			const text = value(name);
			result.set(name, text);
			env[name] = Number(text);
			env[`|${name}|`] = text.length;
		}
		return names.map((name) => result.get(name)!);
	};

	const edges = (rule: GraphRule, count: number): [number, number][] => {
		const first = evaluate(spec.variables[rule.u]?.min ?? "1", env);
		const vertices = evaluate(spec.variables[rule.u]?.max ?? "", env) - first + 1;
		if (!Number.isFinite(vertices) || vertices < 1) throw new Error(`Cannot decide the number of vertices from the range of ${rule.u}.`);
		const label = random.shuffle(Array.from({length: vertices}, (_, i) => i + first));
		const result: [number, number][] = [];
		if (rule.tree || rule.connected) {
			for (let i = 1; i < vertices; i++) result.push([label[random.int(0, i - 1)]!, label[i]!]);
		}
		for (let tries = 0; result.length < count && tries < ATTEMPTS; tries++) {
			const a = random.int(first, first + vertices - 1);
			const b = random.int(first, first + vertices - 1);
			if (rule.simple && (a === b || result.some(([x, y]) => x === a && y === b || x === b && y === a))) continue;
			result.push([a, b]);
		}
		if (result.length !== count) throw new Retry();
		const ordered = spec.rules.some((candidate) => candidate.kind === "relation" && candidate.left === rule.u && candidate.right === rule.v);
		return random.shuffle(result.map(([a, b]) => ordered && a > b || !ordered && random.next() < 0.5 ? [b, a] : [a, b]));
	};

	const walk = (items: readonly Item[]): Node[] => items.map((item): Node => {
		if ("line" in item) return {values: line(item.line)};
		if ("cases" in item) return {cases: Array.from({length: evaluate(item.cases, env)}, () => walk(item.body))};
		if ("queries" in item) return {queries: Array.from({length: evaluate(item.queries, env)}, () => {
			const type = random.int(0, item.types.length - 1);
			return {type, nodes: walk(item.types[type]!)};
		})};
		if ("array" in item) {
			const prefix = line(item.prefix ?? []);
			const values = sequence(item.array, evaluate(item.length, env), item.start);
			for (const rule of spec.rules) {
				if (rule.kind !== "element" || rule.name !== item.array) continue;
				const at = evaluate(rule.index, env) - (item.start ?? 1);
				if (values[at] === undefined) continue;
				if (rule.op === "=") values[at] = rule.value;
				// 避ける値になったら、作り直した値に置き換える
				else for (let tries = 0; values[at] === rule.value && tries < ATTEMPTS; tries++) values[at] = element(item.array, at + (item.start ?? 1));
			}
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
		const graph = spec.rules.find((rule): rule is GraphRule => rule.kind === "graph" && item.rows.includes(rule.u));
		const pairs = graph ? edges(graph, count) : [];
		const columns = item.rows.map((name) => graph && (name === graph.u || name === graph.v) ? [] : sequence(name, count));
		return {rows: Array.from({length: count}, (_, r) => {
			const row = item.rows.map((name, c) => graph && name === graph.u ? String(pairs[r]![0]) : graph && name === graph.v ? String(pairs[r]![1]) : columns[c]![r]!);
			return order(item.rows, row);
		})};
	});

	return walk(spec.input);
}

export function generateInput(spec: Spec, seed: number): string {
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
	throw new Error(`Could not generate an input that satisfies the constraints${reason ? ` (last reason: ${reason})` : ""}.`);
}
