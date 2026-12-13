/** テンプレート、ヘッダー、フッターに書ける変数。サイトごとに使えるものは data/judges/ の variables が決める。 */
export type VariableName = "url" | "task" | "contest" | "title" | "date";

/** 問題の URL から読む問題の ID とコンテストの ID。問題を指さない URL では空にする。 */
const PROBLEM_URL_PATTERNS: Readonly<Record<string, RegExp>> = {
	atcoder: /\/contests\/(?<contest>[^/]+)\/tasks\/(?<task>[^/]+)\/?$/,
	codeforces: /\/(?:contest|gym|problemset\/problem)\/(?<contest>\d+)(?:\/problem)?\/(?<task>[A-Za-z]\d*)\/?$/,
	yukicoder: /\/problems\/(?:no\/)?(?<task>\d+)\/?$/,
	// コースの問題(ITP1_1_A など)は、コースの ID をコンテストの ID として扱う。番号の問題には無い
	aoj: /\/(?<task>(?:(?<contest>[A-Z]+\d*)_\d+_[A-Z])|\d{4})\/?$/,
	libraryChecker: /\/problem\/(?<task>[^/]+)\/?$/,
};

export function problemIds(judgeId: string, pathname: string): {readonly task: string; readonly contest: string} {
	const pattern = PROBLEM_URL_PATTERNS[judgeId];
	// 決まった形の無いサイトは、パスの末尾を問題の ID にする
	if (!pattern) return {task: pathname.split("/").filter(Boolean).at(-1) ?? "", contest: ""};
	const groups = pattern.exec(pathname)?.groups;
	return {task: groups?.["task"] ?? "", contest: groups?.["contest"] ?? ""};
}

/** 見出しや選択肢の先頭に付く記号(AtCoder の「A - 」、Codeforces の「A. 」)を除く。 */
const TITLE_PREFIXES: Readonly<Record<string, RegExp>> = {
	atcoder: /^(?:[A-Z]{1,2}\d*|Ex)\s+-\s+/,
	codeforces: /^[A-Z]\d*(?:\.| -)\s+/,
};

export function problemTitle(judgeId: string, heading: string): string {
	const text = heading.replace(/\s+/g, " ").trim();
	const prefix = TITLE_PREFIXES[judgeId];
	return prefix ? text.replace(prefix, "") : text;
}

/** 手元の時刻の日付を YYYY-MM-DD で返す。 */
export function localDate(now: Date): string {
	const pad = (value: number): string => String(value).padStart(2, "0");
	return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
