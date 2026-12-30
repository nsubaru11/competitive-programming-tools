/**
 * LaTeX の数式を、ブラウザがそのまま表示できる MathML にする。
 * 計算量や添字の式で使う記号だけに対応し、知らない書き方はエラーにする。記号と関数を増やすときは、下の表に足す。
 */

/** そのまま1文字として出す記号。 */
const LETTERS: ReadonlyMap<string, string> = new Map([
	["\\mathcal{O}", "𝒪"],
	["\\alpha", "α"],
	["\\pi", "π"],
	["\\infty", "∞"],
	["\\dots", "…"],
]);

/** 演算子。前後の余白は、ブラウザが記号ごとに決める。 */
const OPERATORS: ReadonlyMap<string, string> = new Map([
	...[..."+=<>,!:"].map(operator => [operator, operator] as const),
	["-", "−"],
	["*", "∗"],
	["\\times", "×"],
	["\\cdot", "⋅"],
	["\\pm", "±"],
	["\\le", "≤"],
	["\\ge", "≥"],
	["\\ne", "≠"],
	["\\sum", "∑"],
	["\\prod", "∏"],
]);

/** 前後の余白を付けない記号。 */
const TIGHT_OPERATORS = ["/", "."];

const OPENING: ReadonlyMap<string, string> = new Map([["(", "("], ["[", "["], ["\\lvert", "|"], ["\\lfloor", "⌊"], ["\\lceil", "⌈"]]);
const CLOSING: ReadonlyMap<string, string> = new Map([[")", ")"], ["]", "]"], ["\\rvert", "|"], ["\\rfloor", "⌋"], ["\\rceil", "⌉"]]);

/** 名前を立体で出す関数。 */
const FUNCTIONS = ["\\log", "\\min", "\\max", "\\gcd"];

/** 関数の名前と、隣の文字の間に入れる余白。 */
const FUNCTION_SPACE = `<mspace width=".17em"></mspace>`;

/** 引数の中をそのまま読む命令、ほかの命令、数、1文字の順に分ける。 */
const TOKEN = /\\(?:text|mathcal)\{[^{}]*\}|\\[a-zA-Z]+|\\.|\d+(?:\.\d+)?|\S/gu;

/** 式の1つ分。種類は、関数の隣に余白を入れるかどうかを決めるのに使う。 */
type Part = {readonly kind: "function" | "operator" | "ordinary"; readonly text: string};

class FormulaReader {
	/** まだ読んでいない部分。 */
	readonly #tokens: string[];

	constructor(latex: string) {
		this.#tokens = latex.match(TOKEN) ?? [];
	}

	/** end の手前まで（省いたときは最後まで）を並べる。 */
	row(end?: string): string {
		let output = "";
		// 式の先頭にある関数の前には、演算子の後と同じく、余白を入れない
		let previous: Part["kind"] = "operator";
		while (this.#tokens.length > 0 && this.#tokens[0] !== end) {
			const {kind, text} = this.#part();
			const kinds = [previous, kind];
			output += (kinds.includes("function") && !kinds.includes("operator") ? FUNCTION_SPACE : "") + this.#withScripts(text);
			previous = kind;
		}
		if (end !== undefined && this.#tokens.shift() === undefined) throw new Error(`${end} is missing`);
		return output;
	}

	/** 後ろに ^ と _ があれば付ける。 */
	#withScripts(base: string): string {
		const scripts = new Map<string, string>();
		while (this.#tokens[0] === "^" || this.#tokens[0] === "_") {
			const mark = this.#tokens.shift()!;
			if (scripts.has(mark)) throw new Error(`${mark} is used twice; use braces`);
			scripts.set(mark, this.#argument());
		}
		const above = scripts.get("^");
		const below = scripts.get("_");
		if (above !== undefined && below !== undefined) return `<msubsup>${base}${below}${above}</msubsup>`;
		if (above !== undefined) return `<msup>${base}${above}</msup>`;
		return below === undefined ? base : `<msub>${base}${below}</msub>`;
	}

	/** ^、_、命令の引数。LaTeX と同じく、波括弧が無ければ、数は1桁だけを読む。 */
	#argument(): string {
		const token = this.#tokens[0];
		if (token !== undefined && /^\d./.test(token)) this.#tokens.splice(0, 1, token[0]!, ...token.slice(1).match(TOKEN)!);
		return this.#part().text;
	}

	#part(): Part {
		const token = this.#tokens.shift();
		if (token === undefined) throw new Error("the formula ends too early");
		const operator = OPERATORS.get(token);
		if (operator !== undefined) return {kind: "operator", text: `<mo>${Bun.escapeHTML(operator)}</mo>`};
		if (TIGHT_OPERATORS.includes(token)) return {kind: "operator", text: `<mo lspace="0" rspace="0">${token}</mo>`};
		const opening = OPENING.get(token);
		if (opening !== undefined) return {kind: "operator", text: `<mo form="prefix" stretchy="false">${opening}</mo>`};
		if (FUNCTIONS.includes(token)) return {kind: "function", text: `<mi>${token.slice(1)}</mi>`};
		return {kind: "ordinary", text: this.#ordinary(token)};
	}

	#ordinary(token: string): string {
		const letter = LETTERS.get(token) ?? (/^[a-z]$/i.test(token) ? token : null);
		if (letter !== null) return `<mi>${letter}</mi>`;
		if (/^\d/.test(token)) return `<mn>${token}</mn>`;
		const closing = CLOSING.get(token);
		if (closing !== undefined) return `<mo form="postfix" stretchy="false">${closing}</mo>`;
		if (token.startsWith("\\text{")) return `<mtext>${Bun.escapeHTML(token.slice("\\text{".length, -1))}</mtext>`;
		switch (token) {
			case "{":
				return `<mrow>${this.row("}")}</mrow>`;
			case "\\sqrt":
				return `<msqrt>${this.#argument()}</msqrt>`;
			case "\\frac":
				return `<mfrac>${this.#argument()}${this.#argument()}</mfrac>`;
			case "\\binom":
				return `<mrow><mo>(</mo><mfrac linethickness="0">${this.#argument()}${this.#argument()}</mfrac><mo>)</mo></mrow>`;
			default:
				throw new Error(`${token} is not supported`);
		}
	}
}

export function toMathML(latex: string): string {
	return `<math>${new FormulaReader(latex).row()}</math>`;
}
