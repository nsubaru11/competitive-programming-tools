/** 問題の解法の1つ。 */
export type Solution = {
	/** 解法が書いてある解説。数は解説のページの番号、pdf は回ごとの PDF。解説に無い解法なら空。 */
	readonly from: readonly (number | "pdf")[];
	/** 使う技法とデータ構造の id。先祖は書かない。 */
	readonly labels: readonly string[];
};

export type Problem = {
	/** 回の ID（abc300）。 */
	readonly contest: string;
	/** 問題の ID。ARC と共通の問題は、ARC の ID になる。 */
	readonly id: string;
	/** 問題の記号。8問目は、時期によって H と Ex の2通りがある。 */
	readonly letter: string;
	readonly title: string;
	/** AtCoder Problems の難易度。値が無ければ null。 */
	readonly difficulty: number | null;
	/** 解法の一覧。まだラベルを付けていなければ空。 */
	readonly solutions: readonly Solution[];
};

/** 問題の記号を、回の中での順に並べたもの。 */
export const LETTERS: readonly string[] = ["A", "B", "C", "D", "E", "F", "G", "H", "Ex"];

/** 記号で絞り込むときの値。H と Ex は同じ値にする。 */
export function letterGroup(letter: string): string {
	return letter === "Ex" ? "H" : letter;
}

/** 回の番号。 */
export function roundOf({contest}: Problem): number {
	return Number(contest.slice("abc".length));
}

/** 回と記号の順に並べるときの比較。 */
export function compareProblems(a: Problem, b: Problem): number {
	return roundOf(a) - roundOf(b) || LETTERS.indexOf(a.letter) - LETTERS.indexOf(b.letter);
}

const BASE = "https://atcoder.jp/contests";

export function problemUrl({contest, id}: Pick<Problem, "contest" | "id">): string {
	return `${BASE}/${contest}/tasks/${id}`;
}

/** 問題の解説の一覧。PDF の解説は、回の解説のページにだけ載っている。 */
export function editorialsUrl(problem: Problem): string {
	const isPdf = problem.solutions.some(({from}) => from.includes("pdf"));
	return isPdf ? editorialUrl(problem, "pdf") : `${problemUrl(problem)}/editorial`;
}

/** 1つの解説のページ。 */
export function editorialUrl({contest}: Problem, from: number | "pdf"): string {
	return from === "pdf" ? `${BASE}/${contest}/editorial` : `${BASE}/${contest}/editorial/${from}`;
}
