import {baseName, evaluate, normalizeTex} from "./expression";
import {isLiteral, type Item, scalarsOf} from "./spec";

/** 添字の付いた名前。`A_i`、`A_{i,j}`、`A _ 1`。 */
const INDEXED = /^([A-Za-z]+)_(\{[^}]*\}|\w+)$/;
const NAMED = /^[A-Za-z]+$/;

const subscript = (token: string) => token.match(INDEXED)?.[2]?.replace(/[{}]/g, "").split(",").map((part) => part.trim()) ?? [];

/** 行と列の添字をつなげて書いた行列("a_{11} a_{12} ... a_{1N}")は、カンマで分ける。 */
function splitMatrixIndexes(block: string): string {
	let text = block.replace(/_\{([^{}]*)\{([^{}]*)\}([^{}]*)\}/g, "_{$1$2$3}");
	const matrices = [...text.matchAll(/([A-Za-z])_\{(00|11)\}\s*\$?\s*\$?\1_\{(01|12)\}/g)].map((m) => m[1]!);
	for (const name of new Set(matrices)) text = text.replace(new RegExp(`(?<![A-Za-z])${name}_\\{([0-9A-Z])([0-9A-Z])\\}`, "g"), `${name}_{$1,$2}`);
	return text;
}

function linesOf(block: string): string[] {
	return splitMatrixIndexes(block).split("\n").map((line) => line.replace(/\b([A-Za-z])\[(\w+)\]/g, "$1_{$2}")).map((line) => normalizeTex(line.replace(/\$|\\\(|\\\)|\\[,;:!]/g, " ").replace(/\\vdots|︙|⋮|・{2,}/g, " : "))
		.replace(/\s+/g, " ").trim()).filter(Boolean);
}

function tokensOf(line: string): string[] {
	return line.replace(/\.\.\./g, " ... ").match(/[A-Za-z]+(?:_(?:\{[^}]*\}|\w+))?|\.\.\.|:|\S/g) ?? [];
}

const isOmission = (tokens: readonly string[]) => tokens.every((token) => token === ":" || token === "..." || token === ".");

/** 添字が start から end まで並ぶときの個数。0 始まりの N-1 は N にする。 */
function countOf(start: string, end: string): string {
	if (start === "1") return end;
	// "p_2 ... p_N" は N-1 個
	if (/^\d+$/.test(start) && start !== "0") return `(${end})-${Number(start) - 1}`;
	const minusOne = end.replace(/\s/g, "").match(/^(.+)-1$/);
	return minusOne ? minusOne[1]! : `(${end})+1`;
}

/** "T / N M / ... / ⋮" のように、テストケースの形を書いて末尾を省略したもの。 */
function repeatedCases(lines: readonly string[], names: Set<string>): Item[] | null {
	const [head, ...rest] = lines;
	if (!head || !NAMED.test(head) || rest.length < 2 || !isOmission(tokensOf(rest.at(-1)!))) return null;
	let body = rest.slice(0, -1);
	// 同じまとまりを2回書いてから省略することもある
	const half = body.length / 2;
	if (Number.isInteger(half) && body.slice(0, half).join("\n") === body.slice(half).join("\n")) body = body.slice(0, half);
	// 末尾の ⋮ が、行の繰り返しの途中のものではないことを確かめる
	if (isOmission(tokensOf(body.at(-1)!))) return null;
	const items = parseLines(body, names);
	if (!items) return null;
	names.add(head);
	return [{line: [head]}, {cases: head, body: items}];
}

/**
 * 「入力」の欄の <pre> を行の並びにする。blocks の2つ目は、テストケースごとの形式。
 * 読めない書き方があれば null。
 */
export function parseFormat(blocks: readonly string[]): {input: Item[]; names: Set<string>} | null {
	const names = new Set<string>();
	const first = linesOf(blocks[0] ?? "");
	if (first.length === 0) return null;
	const main = repeatedCases(first, names) ?? parseLines(first, names);
	if (!main) return null;
	if (blocks.length === 1) return {input: main, names};
	// 1つ目が "T" だけなら、2つ目は T 回並ぶテストケースの形
	const [count] = main.length === 1 ? scalarsOf(main[0]) : [];
	if (count && !isLiteral(count) && blocks.length === 2) {
		const body = parseLines(linesOf(blocks[1]!), names);
		return body && body.length > 0 ? {input: [...main, {cases: count, body}], names} : {input: main, names};
	}
	// "case_1 ... case_T" や "query_1 ... query_Q" の中身が2つ目より後の <pre> にある形
	const at = main.findIndex((item) => "rows" in item && item.rows.length === 1 && /case|query/i.test(item.rows[0]!));
	if (at < 0) return null;
	const bodies: Item[][] = [];
	for (const block of blocks.slice(1)) {
		const body = parseLines(linesOf(block), names);
		if (!body || body.length === 0) return null;
		bodies.push(body);
	}
	const placeholder = main[at] as {rows: string[]; count: string};
	names.delete(placeholder.rows[0]!);
	// どの中身も数で始まれば、クエリの種類が並んでいる
	if (bodies.every((body) => isLiteral(scalarsOf(body[0])[0] ?? ""))) main.splice(at, 1, {queries: placeholder.count, types: bodies});
	else if (bodies.length === 1) main.splice(at, 1, {cases: placeholder.count, body: bodies[0]!});
	else return null;
	return {input: main, names};
}

/** 添字が 1, 2, ..., n と順に増える。"A_1 A_2 A_3" のような、個数の決まった並び。 */
const consecutive = (indexes: readonly (string | undefined)[]) => {
	const from = Number(indexes[0]);
	return (from === 0 || from === 1) && indexes.every((index, at) => index === String(from + at));
};

/** 行の中の、外側の添字 k を # にする。"A_{2,1} ... A_{2,L_2}" は "A_{#,1} ... A_{#,L_#}"。 */
const hideIndex = (line: string, k: string) => line.replace(new RegExp(`_\\{${k},`, "g"), "_{#,")
	.replace(new RegExp(`_\\{${k}\\}`, "g"), "_#").replace(new RegExp(`_${k}(?![\\w{])`, "g"), "_#");

/**
 * 同じ形の行のまとまりが添字を変えて続く形。行ごとに長さの違う配列を持つ。
 * "L_1 A_{1,1} ... A_{1,L_1} / : / L_N A_{N,1} ... A_{N,L_N}" は、L A_1 ... A_L の行を N 回。
 */
function repeatedGroup(lines: readonly string[], from: number, names: Set<string>): {item: Item; end: number} | null {
	for (let size = 1; size <= 4; size++) {
		const template = lines.slice(from, from + size).map((line) => hideIndex(line, "1"));
		// 行ごとの値(L_i)が無いものはグリッドや行列なので、ここでは扱わない
		if (template.length < size || !template.some((line) => line.includes("...")) || !template.some((line) => /_#/.test(line))) continue;
		const matches = (at: number, k: string) => template.every((line, i) => hideIndex(lines[at + i] ?? "", k) === line);
		let at = from + size;
		for (let k = 2; matches(at, String(k)); k++) at += size;
		if (!isOmission(tokensOf(lines[at] ?? ""))) continue;
		while (at < lines.length && isOmission(tokensOf(lines[at]!))) at++;
		const count = lines.slice(at, at + size).join(" ").match(/_\{?([A-Za-z]+)[,}\s]|_\{?([A-Za-z]+)$/);
		const last = count?.[1] ?? count?.[2];
		if (!last || !matches(at, last)) continue;
		const inner = template.map((line) => line.replace(/_\{#,\s*/g, "_{").replace(/_\{#\}|_#/g, ""));
		const body = parseLines(inner, names);
		if (!body) continue;
		return {item: {cases: last, body}, end: at + size - 1};
	}
	return null;
}

function parseLines(lines: readonly string[], names: Set<string>): Item[] | null {
	const items: Item[] = [];
	const rows = lines.map(tokensOf);
	for (let i = 0; i < rows.length; i++) {
		const tokens = rows[i]!;
		const head = tokens[0]!;
		const sub = subscript(head);
		const group = repeatedGroup(lines, i, names);
		if (group) {
			items.push(group.item);
			i = group.end;
			continue;
		}
		// A_{1,1} で始まる縦の並び: グリッド、行列、三角形
		if (sub.length === 2) {
			const name = baseName(head);
			let last = i;
			while (last + 1 < rows.length && (isOmission(rows[last + 1]!) || subscript(rows[last + 1]![0]!).length === 2 && baseName(rows[last + 1]![0]!) === name)) last++;
			const end = subscript(rows[last]!.at(-1)!);
			const rowEnd = subscript(rows[last]![0]!)[0];
			const width = subscript(tokens.at(-1)!)[1];
			if (!rowEnd || !width || end.length !== 2) return null;
			names.add(name);
			if (sub[0] === "1" && sub[1] === "1" && tokens.length === 1 && i < last) {
				if (end[0] !== end[1]) return null;
				items.push({triangle: name, size: end[0]!, shape: "lower"});
			} else if (sub[0] === "1" && sub[1] === "2" && /-\s*1$/.test(rowEnd) && end[1] === width) {
				items.push({triangle: name, size: width, shape: "upper"});
			} else {
				const listed = !tokens.includes("...");
				if (listed && !consecutive(tokens.map((token) => subscript(token)[1]))) return null;
				// 区切りの有無は、最初の要素の直後の空白で決める
				const spaced = /^[A-Za-z]+_\{[^}]*\}\s+[A-Za-z.]/.test(lines[i]!);
				items.push({grid: name, height: countOf(sub[0]!, rowEnd), width: listed ? String(tokens.length) : countOf(sub[1]!, width), spaced});
			}
			i = last;
			continue;
		}
		// 縦の繰り返し: x_1 / x_2 / : / x_N
		if (sub.length === 1 && (sub[0] === "1" || sub[0] === "0") && !tokens.includes("...")) {
			const columns = tokens.map(baseName);
			let last = i;
			while (last + 1 < rows.length && (isOmission(rows[last + 1]!)
				|| rows[last + 1]!.length === columns.length && rows[last + 1]!.every((token, k) => INDEXED.test(token) && baseName(token) === columns[k]))) last++;
			if (last > i) {
				const end = subscript(rows[last]![0]!)[0];
				if (!end || isOmission(rows[last]!)) return null;
				columns.forEach((column) => names.add(column));
				items.push({rows: columns, count: countOf(sub[0]!, end)});
				i = last;
				continue;
			}
		}
		if (tokens.includes("...")) {
			// 横の配列。先頭に別の変数が並んでもよい: K A_1 A_2 ... A_K
			let k = 0;
			while (k < tokens.length && !INDEXED.test(tokens[k]!)) k++;
			const before = tokens.slice(0, k);
			const sequence = tokens.slice(k);
			const name = baseName(sequence[0] ?? "");
			const start = subscript(sequence[0] ?? "");
			const end = subscript(sequence.at(-1) ?? "");
			if (!name || start.length !== 1 || end.length !== 1 || sequence.some((token) => token !== "..." && baseName(token) !== name)) return null;
			if (before.some((token, at) => !NAMED.test(token) && !(at === 0 && isLiteral(token)))) return null;
			before.filter((token) => !isLiteral(token)).forEach((token) => names.add(token));
			names.add(name);
			items.push({array: name, length: countOf(start[0]!, end[0]!), ...(before.length > 0 && {prefix: before}), ...(/^\d+$/.test(start[0]!) && start[0] !== "1" && {start: Number(start[0])})});
			continue;
		}
		if (!tokens.every((token, at) => NAMED.test(token) || INDEXED.test(token) || at === 0 && isLiteral(token))) return null;
		const line = tokens.map(baseName);
		const indexes = tokens.map((token) => subscript(token).join(","));
		if (tokens.length > 1 && line.every((name) => name === line[0]) && consecutive(indexes)) {
			names.add(line[0]!);
			items.push({array: line[0]!, length: String(tokens.length), ...(indexes[0] === "0" && {start: 0})});
			continue;
		}
		// 同じ名前が2つある行は、"X_1 Y_1 X_2 Y_2" のように番号で区別するときだけ読む
		if (new Set(line).size !== line.length && !tokens.every((token) => /^\d+$/.test(subscript(token).join(",")))) return null;
		line.filter((name) => !isLiteral(name)).forEach((name) => names.add(name));
		// "T / A B / : / A B" のような、添字のない縦の繰り返し。回数は直前の1個の値
		const previous = items.at(-1);
		if (previous && "line" in previous && previous.line.length === 1 && i + 2 < rows.length
			&& isOmission(rows[i + 1]!) && rows[i + 2]!.join(" ") === tokens.join(" ")) {
			items.push({rows: line, count: previous.line[0]!});
			i += 2;
			continue;
		}
		items.push({line});
	}
	return items;
}

/**
 * 本文から形式を読めないときに、サンプルから推定する。
 * 1行目の整数を変数にし、続く行がその個数の配列か、その行数の並びになる形だけを扱う。
 */
export function inferFormat(samples: readonly string[]): Item[] | null {
	const tables = samples.map((sample) => sample.trim().split("\n").map((line) => line.trim().split(/\s+/)));
	if (tables.length === 0 || tables.some((table) => !table[0]?.every((token) => /^-?\d+$/.test(token)))) return null;
	const heads = tables[0]![0]!.length;
	if (heads > 4 || tables.some((table) => table[0]!.length !== heads)) return null;
	const names = ["N", "M", "K", "L"].slice(0, heads);
	const items: Item[] = [{line: names}];
	const env = tables.map((table) => Object.fromEntries(names.map((name, i) => [name, Number(table[0]![i])])));
	const at = tables.map(() => 1);
	const next = ["A", "B", "C", "D", "E", "F"];
	while (tables.some((table, t) => at[t]! < table.length)) {
		if (tables.some((table, t) => at[t]! >= table.length)) return null;
		const array = names.find((name) => tables.every((table, t) => table[at[t]!]!.length === env[t]![name]));
		if (array) {
			const name = next.shift();
			if (!name) return null;
			items.push({array: name, length: array});
			at.forEach((_, t) => at[t]!++);
			continue;
		}
		const width = tables[0]![at[0]!]!.length;
		const count = names.find((name) => tables.every((table, t) => {
			const n = evaluate(name, env[t]!);
			return n > 0 && table.slice(at[t]!, at[t]! + n).length === n && table.slice(at[t]!, at[t]! + n).every((row) => row.length === width);
		}));
		if (!count || width > next.length) return null;
		items.push({rows: next.splice(0, width), count});
		at.forEach((_, t) => at[t]! += env[t]![count]!);
	}
	return items;
}
