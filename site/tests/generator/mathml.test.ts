import {expect, test} from "bun:test";
import {toMathML} from "../../generator/mathml";

/** 外側の <math> と、書き方の決まった括弧と余白を短くする。 */
function convert(latex: string): string {
	return toMathML(latex)
		.replace(/^<math>(.*)<\/math>$/, "$1")
		.replace(/<mo form="(?:prefix|postfix)" stretchy="false">(.)<\/mo>/gu, "$1")
		.replaceAll(`<mspace width=".17em"></mspace>`, "_");
}

test("計算量の式を変換し、関数の名前と隣の文字の間を空ける", () => {
	expect(convert("\\mathcal{O}(n \\log n)")).toBe("<mi>𝒪</mi>(<mi>n</mi>_<mi>log</mi>_<mi>n</mi>)");
	expect(convert("\\mathcal{O}(\\log \\log U)")).toBe("<mi>𝒪</mi>(<mi>log</mi>_<mi>log</mi>_<mi>U</mi>)");
	expect(convert("(V + E) \\log V")).toBe("(<mi>V</mi><mo>+</mo><mi>E</mi>)_<mi>log</mi>_<mi>V</mi>");
	expect(convert("\\min(n,m)")).toBe("<mi>min</mi>(<mi>n</mi><mo>,</mo><mi>m</mi>)");
});

test("上付きと下付きは、直後の1文字か、波括弧の中に付ける", () => {
	expect(convert("n^2")).toBe("<msup><mi>n</mi><mn>2</mn></msup>");
	expect(convert("2^{n/2}")).toBe(`<msup><mn>2</mn><mrow><mi>n</mi><mo lspace="0" rspace="0">/</mo><mn>2</mn></mrow></msup>`);
	expect(convert("10^18")).toBe("<msup><mn>10</mn><mn>1</mn></msup><mn>8</mn>");
	expect(convert("\\log_2 n")).toBe("<msub><mi>log</mi><mn>2</mn></msub>_<mi>n</mi>");
	expect(convert("a_i^2")).toBe("<msubsup><mi>a</mi><mi>i</mi><mn>2</mn></msubsup>");
});

test("空白を挟んでも、命令の引数でも、波括弧の無い数は1桁だけを読む", () => {
	expect(convert("10^ 18")).toBe(convert("10^18"));
	expect(convert("x^1.5")).toBe(`<msup><mi>x</mi><mn>1</mn></msup><mo lspace="0" rspace="0">.</mo><mn>5</mn>`);
	expect(convert("\\sqrt12")).toBe("<msqrt><mn>1</mn></msqrt><mn>2</mn>");
	expect(convert("\\frac12")).toBe("<mfrac><mn>1</mn><mn>2</mn></mfrac>");
	expect(convert("10^{18}")).toBe("<msup><mn>10</mn><mrow><mn>18</mn></mrow></msup>");
});

test("同じ種類の添字を重ねると、エラーにする", () => {
	expect(() => toMathML("x_i_j")).toThrow("_ is used twice; use braces");
	expect(() => toMathML("n^2^3")).toThrow("^ is used twice; use braces");
	expect(convert("x_{i_j}")).toBe("<msub><mi>x</mi><mrow><msub><mi>i</mi><mi>j</mi></msub></mrow></msub>");
});

test("引数を取る命令を変換する", () => {
	expect(convert("\\sqrt{n}")).toBe("<msqrt><mrow><mi>n</mi></mrow></msqrt>");
	expect(convert("\\frac{a}{2}")).toBe("<mfrac><mrow><mi>a</mi></mrow><mrow><mn>2</mn></mrow></mfrac>");
	expect(convert("\\binom{n}{i-1}")).toBe(`<mrow><mo>(</mo><mfrac linethickness="0"><mrow><mi>n</mi></mrow><mrow><mi>i</mi><mo>−</mo><mn>1</mn></mrow></mfrac><mo>)</mo></mrow>`);
	expect(convert("\\text{辺 & 点}")).toBe("<mtext>辺 &amp; 点</mtext>");
});

test("括弧の種類に合わせて、余白の付かない側を決める", () => {
	expect(toMathML("\\lvert V\\rvert")).toBe(`<math><mo form="prefix" stretchy="false">|</mo><mi>V</mi><mo form="postfix" stretchy="false">|</mo></math>`);
});

test("知らない命令、足りない括弧と引数をエラーにする", () => {
	expect(() => toMathML("a \\quux b")).toThrow("\\quux is not supported");
	expect(() => toMathML("\\mathcal{P}")).toThrow("\\mathcal{P} is not supported");
	expect(() => toMathML("|S|")).toThrow("| is not supported");
	expect(() => toMathML("2^{n")).toThrow("} is missing");
	expect(() => toMathML("n^")).toThrow("the formula ends too early");
});
