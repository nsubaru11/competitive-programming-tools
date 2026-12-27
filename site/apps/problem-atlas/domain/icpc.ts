// ICPC の国内予選に固有の処理。問題は AOJ（Aizu Online Judge）のページを開き、解説の代わりに審判団の講評を指す。
import type {Problem} from "./problem";
import type {ProblemList} from "./problem-list";

const FILES = "https://storage.googleapis.com/files.icpc.jp";
const UPLOADS = "https://storage.googleapis.com/wp-content.icpc.jp/sites";

/** 審判団の講評。2013年以前と2020年には無い。 */
const COMMENTARIES: Readonly<Record<string, string>> = {
	2014: "https://fileserv.icpc.jp/domestic2014/judge/",
	2015: "https://fileserv.icpc.jp/domestic2015/judge/",
	2016: "https://icpc.jp/2016/domestic/commentaries/",
	2017: `${UPLOADS}/4/2017/07/commentary-fontEmb.pdf`,
	2018: `${UPLOADS}/5/2018/08/commentary.pdf`,
	2019: `${FILES}/domestic2019/commentaries.html`,
	2021: `${FILES}/domestic2021/commentaries.html`,
	2022: `${FILES}/domestic2022/commentaries.html`,
	2023: `${FILES}/domestic2023/commentaries.html`,
	2024: `${FILES}/domestic2024/commentaries/commentaries.html`,
	2025: `${FILES}/domestic2025/commentary.pdf`,
	2026: `${FILES}/domestic2026/analysis.pdf`,
};

/** AtCoder のコンテストと開催の順に並べるための開催日。AtCoder の最初の ABC と ARC より前の年は、年の順だけで決まるので書かない。 */
const DATES: Readonly<Record<string, string>> = {
	2012: "2012-07-06", 2013: "2013-07-12", 2014: "2014-07-11", 2015: "2015-06-26", 2016: "2016-06-24",
	2017: "2017-07-14", 2018: "2018-07-06", 2019: "2019-07-12", 2020: "2020-11-06", 2021: "2021-11-05",
	2022: "2022-07-08", 2023: "2023-07-07", 2024: "2024-07-05", 2025: "2025-07-04", 2026: "2026-07-03",
};
const FIRST_DATED = 2012;

/** AOJ の国内予選の一覧から漏れている問題。どちらも、その年の最後の問題。 */
const UNLISTED: Readonly<Record<string, AojProblem>> = {
	2000: {id: "1113", name: "File Compression"},
	2002: {id: "1123", name: "Enclosing Circles"},
};

type AojProblem = {readonly id: string; readonly name: string};

/** AOJ の国内予選の一覧のうち、使う部分。 */
export type AojContests = readonly {readonly year: number; readonly days: readonly {readonly problems: readonly AojProblem[]}[]}[];

export function problemUrl({id}: Pick<Problem, "id">): string {
	return `https://onlinejudge.u-aizu.ac.jp/problems/${id}`;
}

/** その年の審判団の講評。無い年は undefined。 */
export function commentaryUrl({contest}: Pick<Problem, "contest">): string | undefined {
	return COMMENTARIES[contest.slice(-4)];
}

function startOf(year: number): number {
	const date = year < FIRST_DATED ? `${year}-01-01` : DATES[year];
	if (date === undefined) throw new Error(`Add the date of the ${year} contest to icpc.ts`);
	return Date.parse(`${date}T16:30:00+09:00`) / 1000;
}

/**
 * AOJ の一覧を、AtCoder Problems と同じ形にする。series は種類の ID（icpc-domestic）。記号は公式の問題の順に付ける。
 * AOJ の一覧の題名は英語なので、titles（前からある問題の題名）を先に使う。
 */
export function icpcList(series: string, contests: AojContests, titles: ReadonlyMap<string, string>): ProblemList {
	const rounds = contests.map(({year, days}) => {
		const unlisted = UNLISTED[year];
		return {id: `${series}${year}`, year, problems: [...days.flatMap(({problems}) => problems), ...unlisted ? [unlisted] : []]};
	});
	return {
		contests: rounds.map(({id, year}) => ({id, start_epoch_second: startOf(year)})),
		pairs: rounds.flatMap(({id, problems}) => problems.map((problem, i) => ({contest_id: id, problem_id: problem.id, problem_index: String.fromCharCode(65 + i)}))),
		names: rounds.flatMap(({problems}) => problems.map(({id, name}) => ({id, name: titles.get(id) ?? name.trim()}))),
		models: {},
	};
}
