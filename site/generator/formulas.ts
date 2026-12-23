import {toMathML} from "./mathml";

/** 文書から取り出した数式。 */
export type Formulas = {
	/** 数式の代わりに印を置いた Markdown。 */
	readonly markdown: string;
	/** MathML にできなかった数式。 */
	readonly problems: readonly string[];
	/** Markdown から作った HTML の印を、数式に戻す。 */
	restore(html: string): string;
};

/** コードブロック、コードスパン、\$、別行立ての数式、数式のどれか。前の3つは、中に $ があっても数式ではないので読み飛ばす。 */
const CODE_OR_FORMULA = /(?:^|\n)[ \t]*(`{3,}|~{3,})[\s\S]*?\n[ \t]*\1|(?<!`)(`+)(?!`)[\s\S]*?(?<!`)\2(?!`)|\\\$|\$\$[\s\S]+?\$\$|\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g;

/** 私用領域の文字で番号を挟んだ印。Markdown の記号として読まれない。 */
const MARK = /\uE000(\d+)\uE001/g;

/** GitHub と同じく $…$ で書いた数式を、Markdown として読まれる前に取り出す。 */
export function takeFormulas(markdown: string): Formulas {
	const formulas: string[] = [];
	const problems: string[] = [];
	const convert = (latex: string): string => {
		try {
			return toMathML(latex);
		} catch (error) {
			problems.push(`formula cannot be converted: $${latex}$ (${(error as Error).message})`);
			return Bun.escapeHTML(`$${latex}$`);
		}
	};
	const marked = markdown.replace(CODE_OR_FORMULA, (all: string, _fence?: string, _ticks?: string, latex?: string) => {
		if (all.startsWith("$$")) problems.push(`display formula is not supported: ${all}`);
		if (latex === undefined) return all;
		formulas.push(convert(latex));
		return `\uE000${formulas.length - 1}\uE001`;
	});
	return {
		markdown: marked,
		problems,
		restore: html => html.replace(MARK, (_, index: string) => formulas[Number(index)]!),
	};
}
