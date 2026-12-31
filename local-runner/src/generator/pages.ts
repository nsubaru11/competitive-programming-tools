/** 問題ページの HTML などから、形式の読み取りに使う部分を取り出す。 */

import {extractSamples} from "../cli/parser";
import {normalizeTex} from "./expression";

export type Sample = {input: string; output?: string};

export type ProblemText = {
	/** サイトから取得した問題文。入力例が取れなければ、形式を確かめられていない。 */
	fetched?: boolean;
	/** 「入力」の欄の <pre>。 */
	format: string[];
	samples: Sample[];
	/** 制約の文。数式は `$...$` で囲む。 */
	clauses: string[];
	/** 読み取らない説明文。条件らしい語がないかだけを調べる。 */
	prose?: string;
	/** 本文で順列として与えられる入力の名前。 */
	permutations?: string[];
	/** clauses が、説明文の中の数式を抜き出しただけのもの。 */
	inline?: boolean;
	/** Codeforces の「Input」の段落。 */
	paragraphs?: string[];
};

const ENTITIES: Record<string, string> = {
	amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ", le: "≤", ge: "≥", ne: "≠", times: "×", cdot: "·", hellip: "…", minus: "−", vellip: "⋮",
};

export function decodeEntities(text: string): string {
	return text.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (whole, name: string) => {
		if (name.startsWith("#x")) return String.fromCodePoint(Number.parseInt(name.slice(2), 16));
		if (name.startsWith("#")) return String.fromCodePoint(Number(name.slice(1)));
		return ENTITIES[name] ?? whole;
	});
}

/** タグを除いた文字。改行になるタグは改行にする。 */
export function textOf(html: string): string {
	return decodeEntities(html.replace(/<sub>([\s\S]*?)<\/sub>/gi, "_{$1}").replace(/<sup>([\s\S]*?)<\/sup>/gi, "^{$1}").replace(/<br\s*\/?>\n?/gi, "\n").replace(/<\/(p|div|li|tr)>\n?/gi, "\n").replace(/<\/?[a-zA-Z!][^>]*>/g, ""));
}

const preBlocks = (html: string) => [...html.matchAll(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi)].map(match => textOf(match[1]!.replace(/^\r?\n/, "")));

/** 見出し（h1〜h6）ごとの区切り。 */
function sections(html: string): Array<{title: string; body: string}> {
	return html.split(/(?=<h[1-6]\b)/i).flatMap(part => {
		const match = part.match(/^<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/i);
		return match ? [{title: textOf(match[2]!).trim(), body: part.slice(match[0].length)}] : [];
	});
}

const sectionsNamed = (html: string, name: RegExp) => sections(html).filter(section => name.test(section.title)).map(section => section.body);

/** 箇条書きの項目。無ければ行。 */
function clausesOf(body: string): string[] {
	const list = [...body.matchAll(/<li\b[^>]*>([\s\S]*?)(?=<\/li>|<li\b|<\/?[uo]l\b)/gi)].map(match => textOf(match[1]!));
	const lines = list.length > 0 ? list : textOf(body.replace(/<pre\b[\s\S]*?<\/pre>/gi, "")).split("\n");
	return lines.map(line => line.replace(/\s+/g, " ").trim()).filter(Boolean);
}

/** `\(...\)` などの数式の囲みを `$...$` にそろえる。 */
const dollars = (text: string) => text
	.replace(/\$\$\$([\s\S]*?)\$\$\$|\$\$([\s\S]*?)\$\$|\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g, (_, a, b, c, d) => `$${a ?? b ?? c ?? d}$`);

export function atcoderPage(html: string): ProblemText {
	const japanese = html.includes("class=\"lang-ja\"") ? html.split("<span class=\"lang-en\"")[0]! : html;
	const math = (body: string) => body.replace(/<\/?var>/g, "$");
	let samples: Sample[] = [];
	try {
		samples = extractSamples(html).map(({input, expectedOutput}) => ({input, output: expectedOutput}));
	} catch {
		// 入出力例の無いページ
	}
	// 制約欄の範囲だけでは、本文で入力として与えられる順列を普通の配列と誤認する。
	const statement = sectionsNamed(japanese, /^問題文$/).map(body => textOf(math(body))).join("\n");
	const permutations = [...statement.matchAll(/順列\s*\$([A-Za-z])\$\s*(?:が|を)\s*与え/g)].map(match => match[1]!);
	return {
		format: sectionsNamed(japanese, /^(入力|Input)$/).slice(0, 1).flatMap(body => preBlocks(math(body))),
		clauses: sectionsNamed(japanese, /^(制約|Constraints)$/).flatMap(body => clausesOf(math(body))),
		...(permutations.length && {permutations}),
		samples,
	};
}

/** 説明文の中の、大小の比較がある数式。制約の欄が無いページで使う。 */
const inlineClauses = (prose: string) => [...prose.matchAll(/\$([^$]+)\$/g)].map(match => match[1]!)
	.filter(math => /<|>|\\[lg]e|\\lt|\\gt|≤|≥|≦|≧/.test(math)).map(math => `$${math}$`);

/** 入力例と出力例を順に組にする。個数が違えば、どの入力例の答えか決められないので、出力例を使わない。 */
const pairSamples = (inputs: readonly string[], outputs: readonly string[]): Sample[] =>
	inputs.map((input, i) => inputs.length === outputs.length ? {input, output: outputs[i]} : {input});

export function yukicoderPage(html: string): ProblemText {
	const block = sectionsNamed(html, /^入力$/)[0] ?? "";
	const prose = dollars(textOf(block.replace(/<pre\b[\s\S]*?<\/pre>/gi, "")));
	const inputs = sectionsNamed(html, /^入力$/).slice(1).flatMap(body => preBlocks(body).slice(0, 1));
	const outputs = sectionsNamed(html, /^出力$/).slice(1).flatMap(body => preBlocks(body).slice(0, 1));
	const listed = sectionsNamed(html, /^制約$/).slice(0, 1).flatMap(body => clausesOf(body))
		.map(dollars).map(clause => clause.includes("$") ? clause : wholeMath(clause));
	return {
		format: preBlocks(block).slice(0, 2),
		// 制約の欄が無い問題は、入力の説明の中の数式を読む
		...(listed.length > 0 ? {clauses: listed} : {clauses: inlineClauses(prose), inline: true}),
		prose,
		samples: pairSamples(inputs, outputs),
	};
}

/** 変数の名前と省略の記号だけの行。 */
const FORMAT_LINE = /^(\s|\$|[A-Za-z]{1,3}(_(\{[^}]*\}|\w+))?(?![A-Za-z])|\\[vcl]?dots|[:.…⋮︙・])+$/;

/** AOJ は入力の形式を <pre> のほか、<blockquote> や <br> で区切った段落にも書く。 */
function aojFormat(body: string): string[] {
	const plain = body.replace(/<\/?(var|i)>/gi, "");
	const pre = preBlocks(plain);
	if (pre.length > 0) return pre.slice(0, 1);
	return [...plain.matchAll(/<(blockquote|p)\b[^>]*>([\s\S]*?)<\/\1>/gi)].flatMap(match => {
		const lines = textOf(match[2]!).split("\n").map(line => line.trim()).filter(Boolean);
		return lines.length >= 2 && lines.every(line => FORMAT_LINE.test(line)) ? [lines.join("\n")] : [];
	}).slice(0, 1);
}

/** AOJ は数式の一部だけを <var> で囲む。式の続き全体を1つの $...$ にまとめる。 */
const wholeMath = (text: string) => text.replace(/の(各)?要素/g, "").replace(/\$/g, "").replace(/\\[()[\]]/g, "")
	.replace(/[A-Za-z0-9_{}^+\-*/<>=≤≥≦≧≠,.|()\\ \t×·…−]+/g, run => /[A-Za-z0-9]/.test(run) ? `$${run.trim()}$` : run);

export function aojPage(html: string): ProblemText {
	const sampleBlocks = (name: RegExp) => sectionsNamed(html, name).flatMap(body => preBlocks(body).slice(0, 1));
	// 新しい問題は、見出しではなく表に入力と出力を並べる
	const table = [...(html.match(/<table class="ioexample">([\s\S]*?)<\/table>/i)?.[1] ?? "").matchAll(/<tr>([\s\S]*?)<\/tr>/gi)]
		.map(row => preBlocks(row[1]!)).filter(cells => cells.length === 2);
	const headed = sampleBlocks(/^(Sample Input|入力例|入力の例|Input \d)/i);
	const inputs = headed.length > 0 ? headed : table.map(cells => cells[0]!);
	const outputs = headed.length > 0 ? sampleBlocks(/^(Sample Output|Output for the Sample|出力例|出力の例|入力例に対する出力|Output \d)/i) : table.map(cells => cells[1]!);
	const input = sectionsNamed(html, /^(Input|入力)$/i);
	const listed = sectionsNamed(html, /^(Constraints|制約)$/i).flatMap(body => clausesOf(body.replace(/<\/?var>/gi, ""))).map(wholeMath);
	const prose = textOf(input.join("\n"));
	return {
		format: input.flatMap(aojFormat).slice(0, 1),
		// 古い問題は制約の欄が無く、入力の説明の中に "(1 ≤ N ≤ 100)" と書く
		...(listed.length > 0 ? {clauses: listed} : {clauses: inlineClauses(dollars(prose)), inline: true}),
		prose,
		samples: pairSamples(inputs, outputs),
	};
}

export function codeforcesPage(html: string): ProblemText {
	const from = html.indexOf("class=\"input-specification\"");
	const to = html.indexOf("class=\"output-specification\"");
	const specification = from < 0 ? "" : html.slice(from, to > from ? to : undefined);
	const paragraphs = [...specification.matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi)]
		.map(match => textOf(match[2]!).replace(/\$\$\$/g, "$").replace(/\s+/g, " ").trim()).filter(Boolean);
	const blocks = (name: string) => [...html.matchAll(new RegExp(`<div class="${name}">[\\s\\S]*?<pre\\b[^>]*>([\\s\\S]*?)</pre>`, "g"))]
		.map(match => textOf(match[1]!.replace(/^\r?\n/, "")).replace(/\n*$/, "\n"));
	return {format: [], clauses: [], paragraphs, samples: pairSamples(blocks("input"), blocks("output"))};
}

/**
 * Library Checker の問題文は、library-checker-problems の task.md。
 * toml の [params] の値を、本文の @{param.X} に入れる。
 */
export function libraryCheckerPage(markdown: string, toml: string): ProblemText {
	const params: Record<string, string> = {};
	for (const match of (toml.split("[params]")[1] ?? "").split(/^\[/m)[0]!.matchAll(/^\s*(\w+)\s*=\s*"?([^"\n#]+)"?/gm)) {
		params[match[1]!] = match[2]!.trim().replace(/_/g, "");
	}
	const japanese = markdown
		.replace(/\r/g, "")
		.replace(/@\{lang\.en\}[\s\S]*?(?=@\{lang\.(ja|end)\})/g, "")
		.replace(/@\{lang\.(ja|end)\}\n?/g, "")
		.replace(/@\{param\.(\w+)\}/g, (_, name: string) => params[name] ?? "?");
	const section = (key: string) => japanese.match(new RegExp(`@\\{keyword\\.${key}\\}\\n([\\s\\S]*?)(?=\\n## |$)`))?.[1] ?? "";
	// クエリの種類は、問題の説明の箇条書きに `0 $p$ $x$` の形で書く
	const queries = [...section("statement").matchAll(/^\s*[-*] `(?:\$t(?:_i)?\$\s*=\s*)?(\d+[^`]*)`/gm)].map(match => match[1]!);
	return {
		format: [...[...section("input").matchAll(/(?:~~~|```)\n([\s\S]*?)(?:~~~|```)/g)].map(match => match[1]!), ...new Set(queries)],
		clauses: section("constraints").split("\n").filter(line => /^\s*[-*] /.test(line)).map(line => dollars(line.replace(/^\s*[-*] /, "").trim())),
		prose: `${section("statement")}\n${section("input")}`,
		samples: [],
	};
}

/** サイトごとの書き方の違いを除いて、数式だけの制約の文かを確かめるのに使う。 */
export const normalizeClause = (clause: string) => normalizeTex(clause.replace(/\$/g, ""));
