/** 「入力」の欄の書き方の揺れを除いて、行と語に分ける。 */

import {normalizeTex} from "./expression";

/** 行と列の添字をつなげて書いた行列("a_{11} a_{12} ... a_{1N}")は、カンマで分ける。 */
function splitMatrixIndexes(block: string): string {
	let text = block.replace(/[ \t]*_[ \t]*/g, "_");
	// "a_{ {N-1}, {N-1} }" のような添字の中の波かっこを外す
	text = text.replace(/_\{((?:[^{}]|\{[^{}]*\})*)\}/g, (_, inner: string) => `_{${inner.replace(/[{}]/g, "")}}`);
	const matrices = [...text.matchAll(/([A-Za-z])_\{(00|11)\}\s*\$?\s*\$?(?:(?:\\[cl]?dots|\.\.\.|…|⋯)\s*\$?\s*\$?\1_\{[01][A-Z]\}|\1_\{(?:01|12)\})/g)].map((m) => m[1]!);
	for (const name of new Set(matrices)) text = text.replace(new RegExp(`(?<![A-Za-z])${name}_\\{([0-9A-Z])([0-9A-Z])\\}`, "g"), `${name}_{$1,$2}`);
	return text;
}

/** "\\begin{matrix} a & b \\\\ ... \\end{matrix}" は、行と語に直す。 */
function flattenMatrix(block: string): string {
	return block.replace(/\\begin\{\w*matrix\}([\s\S]*?)\\end\{\w*matrix\}/g,
		(_, body: string) => body.replace(/\n/g, " ").replace(/&/g, " ").replace(/\\\\/g, "\n"));
}

export function linesOf(block: string): string[] {
	return splitMatrixIndexes(flattenMatrix(block).replace(/\\hspace\s*\{[^}]*\}/g, " ")).split("\n")
		// 配列を a[0] や f(0) の形で書くことがある
		.map((line) => line.replace(/\b([A-Za-z])\[(\w+)\]/g, "$1_{$2}").replace(/\b([a-z])\((\d+|[A-Z](?:\s*-\s*1)?)\)/g, "$1_{$2}")).map((line) => normalizeTex(line.replace(/\$|\\\(|\\\)|\\[,;:!]/g, " ").replace(/\\[vd]dots|︙|⋮|⋱|・{2,}/g, " : "))
			.replace(/\s+/g, " ").trim()).filter(Boolean);
}

export function tokensOf(line: string): string[] {
	return line.replace(/(_\d+)(?=[A-Za-z]+_)/g, "$1 ").replace(/\.\.\./g, " ... ").match(/[A-Za-z]+(?:_(?:\{[^}]*\}|\w+))?|\.\.\.|:|\S/g) ?? [];
}
