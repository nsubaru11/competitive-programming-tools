import {applyChain, variableOf} from "./constraints";
import {baseName, normalizeTex} from "./expression";
import {emptySpec, type GraphRule, type Item, type Spec} from "./spec";

const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";

const M = /* language=JSRegexp */ "⟨(\\d+)⟩";

/** 読むだけでよい文。入力の形に影響しない。 */
const IGNORABLE = [
	/^the (description|following descriptions?) (of (the )?)?(each )?test ?cases? (follows?|is as follows)\.?$/i,
	/^the following descriptions are for the test cases\.?$/i,
	/^the description of the test cases follows\.?$/i,
	/^then,? (the )?(descriptions? of )?(the )?test ?cases follows?\.?$/i,
	new RegExp(`^then,? ${M} lines follow(, .*describing .*)?\\.?$`, "i"),
	/^there is an empty line before each test case\.?$/i,
	/^each test case is described as follows\.?$/i,
	/^please note\b.*(32-bit|64-bit|fit into|integer type|long long|fast i\/o|input\/output).*$/i,
	/^note that .*(32-bit|64-bit|fast input|large input).*$/i,
];

type State = {
	spec: Spec;
	names: Set<string>;
	/** テストケース数の変数。無ければ空。 */
	cases: string;
	body: Item[] | null;
	maths: string[];
};

/** 文に分ける。数式の中のピリオドで切らないように、数式は印に置き換えてある。 */
function sentences(paragraph: string): string[] {
	return paragraph
		.split(/(?<=[.!?])\s+(?=[A-Z⟨])|(?<=\.)(?=[A-Z][a-z])|;\s+(?=(?:the|each|then)\b)/)
		.flatMap((part) => part.split(/,?\s+(?:and|then)\s+(?=the (?:second|third|fourth|next) line\b)/i))
		.map((part) => part.trim())
		.filter(Boolean);
}

/** かっこの中の不等式を読み、かっこを取り除く。 */
function takeRanges(text: string, state: State): string {
	return text.replace(/\(([^()]*)\)/g, (whole, inner: string) => {
		const comparisons = [...inner.matchAll(new RegExp(M, "g"))].map((m) => m[1]!).filter((index) => /[<>=]/.test(state.maths[Number(index)]!));
		// 範囲の式のほかに残ってよいのは、文字の種類の説明だけ(文全体から別に読む)
		const rest = inner.replace(new RegExp(M, "g"), "")
			.replace(/["'“‘`]\s*.\s*["'”’`](-?s)?|\b(and|it|consists?|consisting|only|of|the|lowercase|uppercase|english|latin|letters?|digits?|characters?)\b|[;,.\s]/gi, "");
		if (comparisons.length === 0 || rest !== "") return whole;
		for (const index of comparisons) {
			const math = state.maths[Number(index)]!.replace(/\s*[,.]\s*$/, "");
			// 範囲の中にしか名前が現れない文もあるので、数式の名前も知っている名前に加える
			const inside = math.split(/<=|<|>=|>|!=/).slice(1, -1).flatMap((part) => part.split(",")).map((part) => baseName(part.replace(/\|/g, "").trim()));
			const names = new Set([...state.names, ...inside.filter((name) => /^[A-Za-z]+$/.test(name))]);
			if (!applyChain(math, state.spec, names)) state.spec.unreflected.push(`unread range: ${math}`);
		}
		return "";
	});
}

/** "integers n, m and k" の名前の並び。 */
function namesIn(text: string, state: State): string[] {
	const expanded = text.replace(new RegExp(M, "g"), (_, i: string) => ` ${state.maths[Number(i)]!} `).replace(/\$/g, "");
	const names = expanded.split(/,|\band\b|\s+/).map((part) => part.trim()).filter((part) => /^[A-Za-z](_(\{[^}]*\}|\w+))?$/.test(part)).map(baseName);
	return [...new Set(names)];
}

/** 範囲の式から、名前の書かれていない変数を探す。"contains n integers (1 <= a_i <= 10^9)" */
function namesInRanges(raw: string, state: State): string[] {
	const names = [...raw.matchAll(new RegExp(M, "g"))].flatMap((m) => {
		const parts = state.maths[Number(m[1])]!.split(/<=|<|>=|>/);
		return parts.length >= 3 ? parts.slice(1, -1).flatMap((part) => part.split(",")).map((part) => baseName(part.replace(/\|/g, "").trim())) : [];
	});
	return [...new Set(names.filter((name) => /^[A-Za-z]+$/.test(name)))];
}

const COUNT_WORDS: Record<string, number> = {a: 1, an: 1, one: 1, single: 1, two: 2, three: 3, four: 4, five: 5};

/** "consisting of characters 0 and 1" のように、使う文字を並べる書き方。文字と、その書き方を除いた文を返す。 */
function listedCharacters(text: string, state: State): {charset: string; rest: string} {
	const one = /* language=JSRegexp */ `(?:⟨\\d+⟩|["'“‘\`][^"'”’\`\\s]["'”’\`](?:-?s)?)`;
	const found = text.match(new RegExp(`,?\\s*(?:and )?(?:it )?(?:consists?|consisting) (?:only )?of (?:only )?(?:the )?(?:characters? |symbols? |letters? )?(${one}(?:(?:, ?| and | or |, and )${one})+)(?: only)?`, "i"));
	if (!found) return {charset: "", rest: text};
	const characters = [...found[1]!.matchAll(new RegExp(one, "g"))].map((m) => {
		const index = m[0].match(/^⟨(\d+)⟩$/)?.[1];
		return (index === undefined ? m[0].slice(1) : state.maths[Number(index)]!).replace(/\\mathtt|\\texttt|[{}"'“”‘’`]|-?s$/g, "").trim();
	});
	if (characters.some((character) => character.length !== 1)) return {charset: "", rest: text};
	return {charset: characters.join(""), rest: text.replace(found[0], "")};
}

/** 「何行目に何があるか」の1文。読めたら true。 */
function readLayout(text: string, raw: string, state: State): boolean {
	const items = () => state.body ?? state.spec.input;
	const value = (index: string) => state.maths[Number(index)]!.trim();
	const spec = state.spec;

	const opening = text.match(new RegExp(
		`^(?:then,? )?(?:the )?(first|second|third|fourth|fifth|next|only|last|following|each of the next ${M} lines|the next ${M} lines|each of the following ${M} lines|the following ${M} lines|the i-th of the next ${M} lines|the i-th of these lines|then a single line follows,?)`
		+ `(?: \\(and the only\\))?(?: input)?(?: lines?)?(?: of (?:the )?(?:input|each (?:test ?case|testcase)|the test ?case|a test ?case))*`
		+ `(?:,? (?:contains?|consists of|has|have|containing|consisting of|there (?:is|are)))?(?: exactly)? (.*)$`, "i"));
	const following = text.match(new RegExp(`^(?:then,? )?following (?:are|is) ${M} (.*)$`, "i"));
	if (!opening && !following) return false;

	let repeat: string | undefined;
	let rest: string;
	if (following) {
		repeat = value(following[1]!);
		rest = following[2]!;
	} else {
		const index = opening![2] ?? opening![3] ?? opening![4] ?? opening![5] ?? opening![6];
		if (index !== undefined) repeat = value(index);
		rest = opening![7]!;
	}
	if (!state.body && state.spec.input.length > 0 && (state.cases || /each test ?case|a test ?case/i.test(text))) {
		state.body = [];
		state.spec.input.push({cases: state.cases, body: state.body});
	}

	// 説明は "—" より後ろ。条件らしい語があれば確認に回す
	const listed = listedCharacters(rest.replace(new RegExp(`,? where ${M} (denotes|is) the length of [^.]*`, "i"), ""), state);
	const [head, ...description] = listed.rest.split(/\s+[—–-]{1,2}\s+|—|–/);
	const tail = description.join(" ");
	const withRanges = head!;
	let main = takeRanges(withRanges, state).replace(/\s+/g, " ").replace(/\s*\.$/, "").trim()
		.replace(/^(\S+ )?strings?,? each (containing|consisting of)? ?(a )?(non-empty )?string/i, "$1strings");
	const flags = {
		lower: /lowercase/i.test(withRanges),
		upper: /uppercase/i.test(withRanges),
		digits: /\bdigits?\b/i.test(withRanges),
		distinct: /\b(distinct|pairwise different)\b/i.test(main + " " + tail),
		permutation: /\bpermutation\b/i.test(main + " " + tail),
	};
	main = main.replace(/,?\s*(and )?(it )?consist(s|ing) (only )?of (only )?(lowercase|uppercase)? ?(english|latin)? ?(letters?|digits?|characters?)?( and ["'“][^"'”]["'”](-?s)?)?( only)?/i, "")
		.replace(/,?\s*(which are |that are )?(pairwise )?(distinct|different)\b/i, "").trim();

	const worded = main.match(new RegExp(`^(?:a )?string ${M} (?:of|consisting of) ${M} (?:characters?|letters?) (.+)$`, "i"));
	if (worded && repeat === undefined) {
		const characters = [...worded[3]!.matchAll(/['"“‘`]\s*([^'"”’`\s])\s*['"”’`]/g)].map((m) => m[1]!);
		if (characters.length < 2 || worded[3]!.replace(/['"“‘`]\s*[^'"”’`\s]\s*['"”’`]|\band\b|\bor\b|[,.\s]/g, "")) return false;
		const name = baseName(value(worded[1]!));
		Object.assign(variableOf(spec, name), {charset: characters.join(""), length: value(worded[2]!)});
		state.names.add(name);
		items().push({line: [name]});
		return true;
	}

	// グリッド: "a string of length m" が n 行
	const grid = main.match(new RegExp(`^(?:a )?(?:string of length ${M}|(?:exactly )?${M} characters)(?: ${M})?$`, "i"));
	if (grid && repeat !== undefined) {
		const name = grid[3] !== undefined ? baseName(value(grid[3])) : "s";
		const width = value(grid[1] ?? grid[2]!);
		const characters = [...text.matchAll(/['"“‘`]\s*([^'"”’`\s])\s*['"”’`]/g)].map((m) => m[1]);
		const charset = characters.length >= 2 ? [...new Set(characters)].join("") : flags.lower ? LOWER : flags.digits ? DIGITS : "";
		if (!charset) return false;
		variableOf(spec, name).charset = charset;
		items().push({grid: name, height: repeat, width, spaced: false});
		state.names.add(name);
		return true;
	}

	const shape = main.match(new RegExp(
			`^(?:the )?(?:(a single|an|a|one|single|two|three|four|five|[1-5]|${M}) )?(?:space[- ]separated )?(?:non-empty |positive |non-negative )?(?:space[- ]separated )?`
			+ `(integers?|numbers?|strings?|characters?|words?)(?: numbers?)?(?: each)?(.*)$`, "i"))
		?? main.match(new RegExp(`^${M} space[- ]separated (integers?|numbers?|strings?)(.*)$`, "i"));
	if (!shape) return false;
	const long = shape.length === 5;
	const word = long ? shape[1] : undefined;
	const countMath = long ? shape[2] : shape[1];
	const kind = (long ? shape[3] : shape[2])!.toLowerCase();
	const after = (long ? shape[4] : shape[3])!.replace(/^[\s:,]+/, "");

	let length: string | undefined;
	let count = word === undefined ? undefined : COUNT_WORDS[word.toLowerCase().replace(/^a single$/, "one")] ?? (/^\d$/.test(word) ? Number(word) : undefined);
	if (countMath !== undefined) {
		const math = value(countMath);
		if (/^[1-9]$/.test(math)) count = Number(math);
		else length = math;
	}

	// 名前の並びの後ろに、残ってよいのは区切りだけ
	let names = namesIn(after, state);
	const leftover = after.replace(new RegExp(M, "g"), "").replace(/\b[A-Za-z](_\w+)?\b/g, "").replace(/\band\b|\.\.\.|[,.:\s$]/g, "")
		.replace(/^(describing|denoting|representing)[a-z]*$/i, "");
	if (/^(describing|denoting|representing|separated by)\b/i.test(after)) names = [];
	else if (leftover) return false;
	if (names.length === 0) names = namesInRanges(raw, state);
	if (names.length === 0) return false;
	const distinctNames = names;
	if (count !== undefined && count !== distinctNames.length && !(count === 1 && distinctNames.length === 1)) return false;

	const isString = kind.startsWith("string") || kind.startsWith("word") || kind.startsWith("character");
	for (const name of distinctNames) {
		state.names.add(name);
		if (!isString) continue;
		const variable = variableOf(spec, name);
		variable.charset ??= listed.charset || (flags.lower ? LOWER : "") + (flags.upper ? UPPER : "") + (flags.digits ? DIGITS : "") || undefined;
		const question = text.match(/['"“‘`]\s*\?\s*['"”’`]/);
		if (question && variable.charset) variable.charset += "?";
		if (kind.startsWith("character")) variable.length ??= "1";
	}

	if (length !== undefined) {
		if (distinctNames.length !== 1) return false;
		const name = distinctNames[0]!;
		items().push({array: name, length});
		if (flags.permutation) spec.rules.push({kind: "permutation", name});
		else if (flags.distinct) spec.rules.push({kind: "distinct", name});
	} else if (repeat !== undefined) {
		items().push({rows: distinctNames, count: repeat});
	} else {
		if (flags.permutation || flags.distinct && distinctNames.length === 1) return false;
		items().push({line: distinctNames});
		if (!state.body && distinctNames.length === 1 && /number of (the )?(test ?cases|testcases)/i.test(tail)) state.cases = distinctNames[0]!;
	}
	return true;
}

/** 配列や文字の性質、総和、グラフの条件の1文。読めたら true。 */
function readCondition(text: string, state: State): boolean {
	const spec = state.spec;
	const value = (index: string) => state.maths[Number(index)]!.trim();
	const body = text.replace(/^(?:please )?note that /i, "").replace(/\bthe values? of /gi, "").replace(/^(?:it is )?(?:also )?(?:additionally )?guaranteed that /i, "").replace(/^additionally,? /i, "").replace(/\.$/, "");

	if (/^(?:the )?(?:total )?sum of\b/i.test(body)) {
		const names = [...body.matchAll(new RegExp(`(?:sum of|and(?: the sum of)?) ${M}`, "gi"))].map((m) => baseName(value(m[1]!).replace(/\|/g, "")));
		const max = body.match(new RegExp(`(?:not exceed|doesn't exceed|does not exceed|don't exceed|do not exceed|at most|less than or equal to) ${M}`, "i"))?.[1];
		if (!max || names.length === 0) return false;
		for (const name of names) spec.rules.push({kind: "sum", name, max: value(max)});
		return true;
	}

	const graph = (flags: Partial<GraphRule>): boolean => {
		const items = [...spec.input, ...(state.body ?? [])];
		const rows = items.find((item) => "rows" in item && item.rows.length >= 2) as {rows: string[]} | undefined;
		if (!rows) return false;
		let rule = spec.rules.find((candidate): candidate is GraphRule => candidate.kind === "graph");
		if (!rule) spec.rules.push(rule = {kind: "graph", u: rows.rows[0]!, v: rows.rows[1]!});
		Object.assign(rule, flags);
		return true;
	};
	if (/^(?:the )?(?:given |these )?(?:edges|graph) (?:form|forms|is) a tree$/i.test(body)) return graph({tree: true, simple: true, connected: true});
	if (/^(?:the )?(?:given )?graph is (?:a )?(?:simple and connected|connected and simple)(?: graph)?$/i.test(body)) return graph({simple: true, connected: true});
	if (/^(?:the )?(?:given )?graph is connected$/i.test(body)) return graph({connected: true});
	if (/^(?:the )?(?:given )?graph (?:is simple|(?:does not|doesn't) (?:contain|have) (?:any )?(?:self-?loops?|loops) (?:or|and|nor) (?:multiple|parallel) edges|has no (?:self-?loops?|loops) (?:or|and) (?:multiple|parallel) edges)$/i.test(body)) return graph({simple: true});
	if (/^there are no (?:self-?loops?|loops) (?:or|and|nor) (?:multiple|parallel) edges$/i.test(body)) return graph({simple: true});

	let found = body.match(new RegExp(`^(?:the )?(?:array |sequence )?${M} is a permutation(?: of .*)?$`, "i"));
	if (found) {
		spec.rules.push({kind: "permutation", name: baseName(value(found[1]!).split(",")[0]!)});
		return true;
	}
	found = body.match(new RegExp(`^all (?:the )?(?:values |elements )?(?:of )?${M} are (?:pairwise )?(?:distinct|different)$`, "i"));
	if (found) {
		spec.rules.push({kind: "distinct", name: baseName(value(found[1]!).split(",")[0]!)});
		return true;
	}
	return false;
}

/**
 * Codeforces の「Input」の段落を読む。数式は `$...$` で囲まれている。
 * 文の全体を読めないものは unreflected に残す。
 */
export function readEnglish(paragraphs: readonly string[]): {spec: Spec; names: Set<string>} {
	const state: State = {spec: emptySpec(), names: new Set(), cases: "", body: null, maths: []};
	const spec = state.spec;
	for (const paragraph of paragraphs) {
		const marked = paragraph
			.replace(/\$\$\$|\$([^$]*)\$/g, (whole, math: string | undefined) => math === undefined ? "$" : `⟨${state.maths.push(normalizeTex(math)) - 1}⟩`)
			// 数式の印がない古い問題: (1 ≤ n ≤ 10^5)
			.replace(/\(([^()⟨⟩]*(?:<=|≤)[^()⟨⟩]*)\)/g, (_, math: string) => `(⟨${state.maths.push(normalizeTex(math)) - 1}⟩)`)
			.replace(/\s+/g, " ")
			.trim();
		for (const sentence of sentences(marked)) {
			if (IGNORABLE.some((pattern) => pattern.test(sentence))) {
				if (/test ?cases/i.test(sentence) && state.cases === "" && spec.input.length === 1 && "line" in spec.input[0]! && spec.input[0].line.length === 1) {
					state.cases = spec.input[0].line[0]!;
				}
				continue;
			}
			const before = JSON.stringify([spec.variables, spec.rules, spec.unreflected, [...state.names]]);
			const items = state.body ?? spec.input;
			const length = items.length;
			const body = state.body;
			if (readLayout(sentence, sentence, state) || readCondition(sentence, state)) continue;
			// 読めなかった文は、途中まで反映した内容を戻す
			const [variables, rules, unreflected, names] = JSON.parse(before) as [Spec["variables"], Spec["rules"], string[], string[]];
			Object.assign(spec, {variables, rules, unreflected});
			state.names = new Set(names);
			items.length = length;
			if (!body && state.body) {
				state.body = null;
				spec.input.pop();
			}
			spec.unreflected.push(`unread: ${sentence.replace(new RegExp(M, "g"), (_, i: string) => `$${state.maths[Number(i)]}$`)}`);
		}
	}
	// ループの中で使う名前を、本体が空のまま残さない
	if (state.body?.length === 0) spec.input.pop();
	return {spec, names: state.names};
}
