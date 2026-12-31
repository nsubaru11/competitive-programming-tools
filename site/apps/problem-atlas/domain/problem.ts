/** 解法が書いてある解説。数は AtCoder の解説のページの番号、pdf は回ごとの PDF、commentary は ICPC の審判団の講評。 */
export type Source = number | "pdf" | "commentary";

/** 解説に無い解法の出どころ。AI が考えたものと、サイトの作者の解答から取ったもの。 */
export type SolutionAuthor = "ai" | "author";

/** 問題の解法の1つ。 */
export type Solution = {
	/** 解法が書いてある解説。解説に無い解法なら空。 */
	readonly from: readonly Source[];
	/** 使う技法とデータ構造の id。先祖は書かない。 */
	readonly labels: readonly string[];
	/** 解説に無い解法だけに書く。 */
	readonly by?: SolutionAuthor;
	/** 考え方と計算量の説明。解説に無い解法だけに書く。 */
	readonly note?: string;
};

/** 問題が出た場所。 */
export type Place = {
	/** コンテストの ID（abc300）。 */
	readonly contest: string;
	/** 問題の記号。ABC の8問目は、時期によって H と Ex の2通りがある。 */
	readonly letter: string;
};

export type Problem = Place & {
	/** 問題の ID。AOJ の問題では、問題番号（1611）。2つのコンテストに共通の問題では、もう一方のコンテストの名前で始まることがある。 */
	readonly id: string;
	readonly title: string;
	/** AtCoder Problems の難易度。値が無ければ null。 */
	readonly difficulty: number | null;
	/** 同じ問題が出た、ほかの場所。無ければ書かない。 */
	readonly also?: readonly Place[];
	/** 解法の一覧。まだラベルを付けていなければ空。 */
	readonly solutions: readonly Solution[];
};

/** 問題が出た場所を、すべて並べる。 */
export function placesOf(problem: Problem): readonly Place[] {
	return [problem, ...problem.also ?? []];
}

/** 絞り込みと並べ替えに使う記号。H と Ex、F と F2 のような組は、同じ記号にする。 */
export function letterGroup(letter: string): string {
	return letter === "Ex" ? "H" : letter.replace(/^([A-Z])\d+$/, "$1");
}

/** 同じコンテストの問題を、記号の順に並べるときの比較。 */
export function compareLetters(a: string, b: string): number {
	return letterGroup(a).localeCompare(letterGroup(b), "en") || a.length - b.length || a.localeCompare(b, "en");
}
