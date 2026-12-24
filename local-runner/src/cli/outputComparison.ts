import {withinAllowableError} from "@cp-tools/shared";

// 期待する出力と実際の出力の比較。判定（AC/WA）、差分の表示、不一致の集計は、どれもここの結果を使う。

/** 問題文を読まないコマンド（localtest、crosscheck）で認める誤差。Easy Test+ の既定と同じ。 */
export const DEFAULT_ALLOWABLE_ERROR = 1e-6;

export type ComparedLine = {
	/** 期待する出力の行。その行が無ければ undefined。 */
	readonly expected: string | undefined;
	readonly actual: string | undefined;
	readonly matches: boolean;
};

/** 出力を行に分ける。AtCoder の既定のジャッジに合わせ、改行の種類、行末の空白、末尾の空行の違いを除く。 */
function toComparableLines(text: string): string[] {
	const normalized = text
		.replace(/\r\n?/g, "\n")
		.replace(/[ \t]+$/gm, "")
		.replace(/\n+$/, "");
	return normalized.length === 0 ? [] : normalized.split("\n");
}

/** 1行どうしが一致するか。違ってよいのは小数の誤差だけで、空白の数や種類の違いは認めない。 */
function linesMatch(expected: string | undefined, actual: string | undefined, allowableError: number): boolean {
	if (expected === actual) return true;
	if (expected === undefined || actual === undefined || allowableError <= 0) return false;
	const wanted = expected.split(/(\s+)/);
	const parts = actual.split(/(\s+)/);
	return parts.length === wanted.length
		&& parts.every((part, i) => part === wanted[i] || withinAllowableError(part, wanted[i], allowableError));
}

/** 出力を行ごとに比べる。空白で分けずに比べるので、改行の位置の違いも不一致になる。 */
export function compareOutputs(expected: string, actual: string, allowableError: number): ComparedLine[] {
	const expectedLines = toComparableLines(expected);
	const actualLines = toComparableLines(actual);
	return Array.from({length: Math.max(expectedLines.length, actualLines.length)}, (_, i) => ({
		expected: expectedLines[i],
		actual: actualLines[i],
		matches: linesMatch(expectedLines[i], actualLines[i], allowableError),
	}));
}
