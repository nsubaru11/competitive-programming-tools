import {toMathML} from "./mathml";

/** 文書から取り出した数式。 */
export type Formulas = {
	/** 数式の代わりに印を置いた Markdown。 */
	readonly markdown: string;
	/** Markdown から作った HTML の印を、数式に戻す。コードと属性（リンク先、画像の代わりの文字など）の中では、元の文字に戻す。 */
	restore(html: string): RestoredHtml;
};

export type RestoredHtml = {
	readonly html: string;
	/** MathML にできなかった数式。 */
	readonly problems: readonly string[];
};

/** 文書に書いた数式。別行立てなら、latex は null。 */
type Formula = {readonly source: string; readonly latex: string | null};

/** コードブロック、コードスパン、\$、別行立ての数式、数式のどれか。前の3つは、中に $ があっても数式ではないので読み飛ばす。 */
const CODE_OR_FORMULA = /(?:^|\n)[ \t]*(`{3,}|~{3,})[\s\S]*?\n[ \t]*\1|(?<!`)(`+)(?!`)[\s\S]*?(?<!`)\2(?!`)|\\\$|\$\$[\s\S]+?\$\$|\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g;

/** 私用領域の文字で番号を挟んだ印。Markdown の記号として読まれない。URL の中では、% を使った形に変わる。 */
const MARK = /\uE000(\d+)\uE001/g;
const MARK_IN_URL = /%EE%80%80(\d+)%EE%80%81/gi;

/** HTML のコメント、タグ、文字のどれか。 */
const HTML_PART = /<!--[\s\S]*?-->|<(\/?)([a-z][\w-]*)(?:"[^"]*"|'[^']*'|[^'">])*>|[^<]+|</gi;

/**
 * GitHub と同じく $…$ で書いた数式を、Markdown として読まれる前に取り出す。
 * 字下げしたコードやリンク先は、Markdown を読むまで見分けられない。そのため、数式にするかどうかは HTML になってから決める。
 */
export function takeFormulas(markdown: string): Formulas {
	const formulas: Formula[] = [];
	const marked = markdown.replace(CODE_OR_FORMULA, (all: string, _fence?: string, _ticks?: string, latex?: string) => {
		const isDisplay = all.startsWith("$$");
		if (latex === undefined && !isDisplay) return all;
		formulas.push({source: all, latex: latex ?? null});
		const mark = `\uE000${formulas.length - 1}\uE001`;
		// 別行立ての数式は、中に改行があると文書の形が変わるので、元の文字を残し、場所だけを覚える
		return isDisplay ? mark + all : mark;
	});
	return {markdown: marked, restore: html => restoreFormulas(html, formulas)};
}

function restoreFormulas(html: string, formulas: readonly Formula[]): RestoredHtml {
	const problems: string[] = [];
	const inAttributes = new Set<number>();
	let codeDepth = 0;
	const sourceOf = (index: number): string => formulas[index]!.latex === null ? "" : formulas[index]!.source;
	const convert = (index: number): string => {
		const {source, latex} = formulas[index]!;
		// URL をそのまま書いたリンクでは、リンク先と同じ印が文字にも入る
		if (codeDepth > 0 || inAttributes.has(index)) return Bun.escapeHTML(sourceOf(index));
		if (latex === null) {
			problems.push(`display formula is not supported: ${source}`);
			return "";
		}
		try {
			return toMathML(latex);
		} catch (error) {
			problems.push(`formula cannot be converted: ${source} (${(error as Error).message})`);
			return Bun.escapeHTML(source);
		}
	};
	const restored = html.replace(HTML_PART, (part: string, close?: string, tag?: string) => {
		if (!part.startsWith("<")) return part.replace(MARK, (_, index: string) => convert(Number(index)));
		if (tag !== undefined && /^(?:pre|code)$/i.test(tag)) codeDepth = Math.max(0, codeDepth + (close === "/" ? -1 : 1));
		const keep = (index: string): string => {
			inAttributes.add(Number(index));
			return sourceOf(Number(index));
		};
		return part
			.replace(MARK, (_, index: string) => Bun.escapeHTML(keep(index)))
			.replace(MARK_IN_URL, (_, index: string) => Bun.escapeHTML(encodeURI(keep(index))));
	});
	return {html: restored, problems};
}
