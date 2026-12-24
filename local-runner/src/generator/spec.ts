import fs from "node:fs";
import {AppError, errorMessage} from "@cp-tools/shared";

/**
 * 入力の形式と制約。`gen.json` にこの形で保存し、利用者が手で直せる。
 * 数の範囲や長さは "2 * 10^5" や "N-1" のような式の文字列で持つ。
 */

/** 入力の行の並び。上から順に読む。 */
export type Item =
	| {line: string[]}
	/** prefix は同じ行で配列より前に並ぶ値："K A_1 ... A_K"。start は最小の添字（省くと 1）。 */
	| {array: string; length: string; prefix?: string[]; start?: number; reverse?: boolean; packed?: boolean}
	| {rows: string[]; count: string; start?: number}
	| {grid: string; height: string; width: string; spaced: boolean}
	/** lower は i 行目が i 個、upper は i 行目が size - i 個（size - 1 行）。 */
	| {triangle: string; size: string; shape: "lower" | "upper"}
	/** cases の回数だけ body を繰り返す。 */
	| {cases: string; body: Item[]}
	/** クエリを queries 回。各回は types のどれかで、行の先頭の数で見分ける。 */
	/** start は最初のクエリの番号（省くと 1）。 */
	| {queries: string; types: Item[][]; start?: number};

export type Variable = {
	min?: string;
	max?: string;
	/** 生成する値（長さ）の上限。省くと小さい既定値を使う。 */
	testMax?: number;
	/** 文字列に使う文字。あれば文字列の変数。 */
	charset?: string;
	/** 文字列の長さ。minLength があれば minLength 以上 length 以下。 */
	length?: string;
	minLength?: string;
	choices?: string[];
	prime?: boolean;
};

export type Rule =
	| {kind: "sorted"; name: string; strict: boolean}
	| {kind: "permutation"; name: string}
	/** others があれば、name と others の値の全部が相異なる。 */
	| {kind: "distinct"; name: string; others?: string[]}
	| {kind: "relation"; left: string; op: "<" | "<=" | "!="; right: string}
	| {kind: "graph"; u: string; v: string; simple?: boolean; connected?: boolean; tree?: boolean}
	/** others は合算する変数。perCase がなければ入力全体で合算する。 */
	| {kind: "sum"; name: string; max: string; min?: string; others?: string[]; perCase?: boolean}
	| {kind: "product"; expr: string; max: string; min?: string}
	| {kind: "sameLength"; left: string; right: string}
	/** 同じ添字の（left, right）の組が重ならない。 */
	| {kind: "distinctPairs"; left: string; right: string; unordered?: boolean}
	/** 添字が index の要素は value である（op が != なら value でない）。 */
	| {kind: "element"; name: string; index: string; op: "=" | "!="; value: string}
	/** value がちょうど1回現れる。 */
	| {kind: "once"; name: string; value: string};

export type Spec = {
	url?: string;
	input: Item[];
	variables: Record<string, Variable>;
	rules: Rule[];
	/** 読み取れなかった条件。空になるまで生成に使わない。 */
	unreflected: string[];
};

export type GraphRule = Extract<Rule, {kind: "graph"}>;

export function emptySpec(): Spec {
	return {input: [], variables: {}, rules: [], unreflected: []};
}

/** 値が決まっている語（クエリの種類の番号）。変数ではない。 */
export const isLiteral = (name: string) => /^\d+$/.test(name);

/** 行の先頭に並ぶ変数と定数。 */
export function scalarsOf(item: Item | undefined): string[] {
	return !item ? [] : "line" in item ? item.line : "array" in item ? item.prefix ?? [] : [];
}

/** 入れ子の中も含めたすべての項目。 */
export function flatItems(items: readonly Item[]): Item[] {
	return items.flatMap(item => "cases" in item ? [item, ...flatItems(item.body)]
		: "queries" in item ? [item, ...item.types.flatMap(flatItems)] : [item]);
}

/** 入力に現れる変数の名前。 */
export function inputNames(items: readonly Item[]): string[] {
	const names = flatItems(items).flatMap(item =>
		"line" in item ? item.line
			: "array" in item ? [...item.prefix ?? [], item.array]
				: "rows" in item ? item.rows
					: "grid" in item ? [item.grid]
						: "triangle" in item ? [item.triangle]
							: []);
	return [...new Set(names.filter(name => !isLiteral(name)))];
}

const ITEM_KEYS = ["line", "array", "rows", "grid", "triangle", "cases", "queries"];
const RULE_KINDS = ["sorted", "permutation", "distinct", "relation", "graph", "sum", "product", "sameLength", "distinctPairs", "element", "once"];

/** 手で直した gen.json の書き間違いを、使う前に知らせる。 */
export function parseSpec(text: string): Spec {
	const value = JSON.parse(text) as Partial<Spec> | null;
	const object = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
	if (!object(value) || !Array.isArray(value.input) || !object(value.variables)) {
		throw new AppError("input", '"input" (array) and "variables" (object) are required.');
	}
	const items = (list: unknown[]): void => {
		for (const item of list) {
			if (!object(item) || !ITEM_KEYS.some(key => key in item)) throw new AppError("input", `Unknown input item: ${JSON.stringify(item)}`);
			if ("cases" in item) {
				if (!Array.isArray(item.body)) throw new AppError("input", `"cases" needs "body": ${JSON.stringify(item)}`);
				items(item.body);
			}
			if ("queries" in item) {
				if (!Array.isArray(item.types) || !item.types.every(Array.isArray)) throw new AppError("input", `"queries" needs "types": ${JSON.stringify(item)}`);
				item.types.forEach(items);
			}
		}
	};
	items(value.input);
	for (const rule of value.rules ?? []) {
		if (!RULE_KINDS.includes(rule?.kind)) throw new AppError("input", `Unknown rule: ${JSON.stringify(rule)}`);
	}
	return {url: value.url, input: value.input, variables: value.variables, rules: value.rules ?? [], unreflected: value.unreflected ?? []};
}

/** gen.json を読む。書き間違いは、ファイルの場所と一緒に知らせる。 */
export function readSpec(file: string): Spec {
	try {
		return parseSpec(fs.readFileSync(file, "utf8"));
	} catch (error) {
		throw new AppError("input", `Could not read ${file}: ${errorMessage(error)}`, {hint: "Fix it, or make it again with lr gen -f.", cause: error});
	}
}

/** 手で直しやすいように、項目と変数を1行ずつ書く。 */
export function formatSpec(spec: Spec): string {
	const list = (values: readonly unknown[]) => values.length === 0 ? "[]" : `[\n${values.map(value => `\t\t${JSON.stringify(value)}`).join(",\n")}\n\t]`;
	const variables = Object.entries(spec.variables).map(([name, value]) => `\t\t${JSON.stringify(name)}: ${JSON.stringify(value)}`);
	return [
		"{",
		...(spec.url ? [`\t"url": ${JSON.stringify(spec.url)},`] : []),
		`\t"input": ${list(spec.input)},`,
		`\t"variables": ${variables.length === 0 ? "{}" : `{\n${variables.join(",\n")}\n\t}`},`,
		`\t"rules": ${list(spec.rules)},`,
		`\t"unreflected": ${list(spec.unreflected)}`,
		"}",
		"",
	].join("\n");
}
