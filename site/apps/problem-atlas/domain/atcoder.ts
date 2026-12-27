// AtCoder のページの URL。サイトごとに違う処理は、ここに置く。
import type {Problem} from "./problem";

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
