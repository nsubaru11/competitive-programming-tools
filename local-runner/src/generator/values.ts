/** 1 回分のケースで使う値と数列を作る。長さと使用済みの値はほかのケースと共有しない。 */
import {AppError} from "@cp-tools/shared";
import {isPrime, PRIME_LIMIT} from "./checks";
import {evaluate} from "./expression";
import type {Env} from "./input";
import {flatItems, isLiteral, type Rule, type Spec} from "./spec";

/** 反例を読める大きさにする既定の上限。変数の testMax で変えられる。 */
const CAPS = {array: 6, string: 8, rows: 5, grid: 4, cases: 3, value: 10} as const;
export const ATTEMPTS = 300;

/** シードが同じなら同じ並びになる擬似乱数（mulberry32）。 */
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
export class Retry extends Error {}

/** 変数が長さや個数として使われる場所に応じた上限。 */
export function sizeCaps(spec: Spec): Map<string, number> {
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

type ValueGenerator = {
	/** 変数の値を1つ作る。 */
	value(name: string): string;
	/** 添字が start から始まる length 個の並びを作る。 */
	sequence(name: string, length: number, start?: number): string[];
};

/** spec の範囲と条件に合う値を乱数で作る。この試行で条件を満たせなければ {@link Retry} を投げる。 */
export function valueGenerator(spec: Spec, random: Random, caps: ReadonlyMap<string, number>, env: Env): ValueGenerator {
	const lengths = new Map<string, number>();
	/** 複数の並びで相異なる値の、使った分。 */
	const taken = new Map<Rule, Set<string>>();

	const range = (name: string): [number, number] => {
		const variable = spec.variables[name];
		const min = evaluate(variable?.min ?? "", env);
		const max = evaluate(variable?.max ?? "", env);
		if (!Number.isFinite(min) || Number.isNaN(max)) throw new AppError("input", `Cannot decide the range of ${name}: min is ${variable?.min ?? "not set"}, max is ${variable?.max ?? "not set"}. Write numbers or expressions of earlier variables.`);
		if (min > max) throw new Retry();
		if (min > Number.MAX_SAFE_INTEGER || max < Number.MIN_SAFE_INTEGER) throw new AppError("input", `Cannot represent the range of ${name} accurately.`);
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
		const same = spec.rules.find(rule => rule.kind === "sameLength" && rule.right === name) as {left: string} | undefined;
		let length = same ? lengths.get(same.left) : undefined;
		if (length === undefined) {
			const max = evaluate(variable.length ?? "", env);
			if (!Number.isFinite(max)) throw new AppError("input", `Cannot decide the length of ${name}: length is ${variable.length ?? "not set"}. Write a number or an expression of earlier variables.`);
			if (variable.minLength === undefined) length = max;
			else {
				const min = evaluate(variable.minLength, env);
				length = random.int(min, Math.min(max, Math.max(min, variable.testMax ?? CAPS.string)));
			}
		}
		lengths.set(name, length);
		const specials = specialValues(name);
		if (specials.length > 0) return placeOnce(name, length, specials).join("");
		return Array.from({length}, () => random.pick([...variable.charset!])).join("");
	};

	const value = (name: string): string => {
		if (isLiteral(name)) return name;
		const variable = spec.variables[name] ?? {};
		if (variable.charset) return word(name);
		if (variable.choices) return random.pick(variable.choices);
		const [min, max] = small(name);
		if (variable.prime) {
			if (min > PRIME_LIMIT) throw new AppError("input", `Cannot verify large primes for ${name}.`);
			const primes = Array.from({length: max - min + 1}, (_, i) => min + i).filter(isPrime);
			if (primes.length === 0) throw new Retry();
			return String(random.pick(primes));
		}
		return String(random.int(min, max));
	};

	/** 範囲に添字を使う制約のために、要素の番号を置いて値を作る。 */
	const element = (name: string, index: number): string => {
		const previous = env.i;
		env.i = index;
		const text = value(name);
		if (previous === undefined) delete env.i;
		else env.i = previous;
		return text;
	};

	const specialValues = (name: string) => spec.rules.flatMap(rule => rule.kind === "once" && rule.name === name ? [rule.value] : []);

	const drawSequence = (name: string, length: number, start = 1): string[] => {
		if (spec.rules.some(rule => rule.kind === "permutation" && rule.name === name)) {
			const first = spec.variables[name]?.min === "0" ? 0 : 1;
			return random.shuffle(Array.from({length}, (_, i) => String(i + first)));
		}
		const sorted = spec.rules.find(rule => rule.kind === "sorted" && rule.name === name) as {strict: boolean} | undefined;
		const shared = spec.rules.find(rule => rule.kind === "distinct" && rule.others && [rule.name, ...rule.others].includes(name));
		const used = shared ? taken.get(shared) ?? new Set<string>() : new Set<string>();
		if (shared) taken.set(shared, used);
		const distinct = sorted?.strict || shared !== undefined || spec.rules.some(rule => rule.kind === "distinct" && rule.name === name);
		const variable = spec.variables[name];
		const specials = specialValues(name);
		if (specials.length > 0) return placeOnce(name, length, specials);
		if (!distinct && !sorted) return Array.from({length}, (_, i) => element(name, i + start));
		if (variable?.charset || variable?.choices) {
			const values = new Set<string>();
			for (let tries = 0; values.size < length && tries < ATTEMPTS; tries++) values.add(value(name));
			if (values.size < length) throw new Retry();
			return [...values];
		}
		const [min, max] = range(name);
		const [low, high] = small(name);
		const top = Math.min(max, Math.max(high, low + (distinct ? (length + used.size) * 2 : 0)));
		const values: number[] = [];
		for (let tries = 0; values.length < length && tries < ATTEMPTS; tries++) {
			const candidate = random.int(Math.max(min, low), top);
			if (!distinct || !values.includes(candidate) && !used.has(String(candidate))) values.push(candidate);
		}
		if (values.length < length) throw new Retry();
		if (sorted) values.sort((a, b) => a - b);
		if (shared) values.forEach(v => used.add(String(v)));
		return values.map(String);
	};

	/** 1回だけ現れる値を別々の場所に置き、残りはほかの文字にする。 */
	const placeOnce = (name: string, length: number, specials: readonly string[]): string[] => {
		const others = [...spec.variables[name]?.charset ?? ""].filter(character => !specials.includes(character));
		if (length < specials.length || length > specials.length && others.length === 0) throw new Retry();
		if (length === specials.length) return random.shuffle([...specials]);
		const values = Array.from({length}, () => random.pick(others));
		const places = random.shuffle(Array.from({length}, (_, i) => i));
		specials.forEach((special, i) => values[places[i]!] = special);
		return values;
	};

	/** 指定された要素は、横に並べる配列でも、縦に並べる列でも同じ添字で扱う。 */
	const sequence = (name: string, length: number, start = 1): string[] => {
		const values = drawSequence(name, length, start);
		for (const rule of spec.rules) {
			if (rule.kind !== "element" || rule.name !== name) continue;
			const at = evaluate(rule.index, env) - start;
			if (values[at] === undefined) throw new Retry();
			if (rule.op === "=") values[at] = rule.value;
			else for (let tries = 0; values[at] === rule.value && tries < ATTEMPTS; tries++) values[at] = element(name, at + start);
		}
		return values;
	};

	return {value, sequence};
}
