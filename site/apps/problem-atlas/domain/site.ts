// 問題を載せているサイトごとに違う、リンクの作り方と言葉。
import * as atcoder from "./atcoder";
import * as icpc from "./icpc";
import type {Problem, Source} from "./problem";

export type Site = {
	/** AC の記録を読まず、利用者が自分で印を付けるか。 */
	readonly isSelfReported: boolean;
	/** 解法の出典の呼び方。 */
	readonly sourceName: string;
	/** 出典の一覧の呼び方。 */
	readonly sourcesName: string;
	readonly problemUrl: (problem: Problem) => string;
	/** 1つの出典のページ。そのサイトに無い出典なら undefined。 */
	readonly sourceUrl: (problem: Problem, source: Source) => string | undefined;
	/** 出典の一覧のページ。無ければ undefined。 */
	readonly sourcesUrl: (problem: Problem) => string | undefined;
};

const SITES = {
	atcoder: {
		isSelfReported: false,
		sourceName: "解説",
		sourcesName: "解説の一覧",
		problemUrl: atcoder.problemUrl,
		sourceUrl: (problem, source) => source === "pdf" || Number.isInteger(source) ? atcoder.editorialUrl(problem, source as number | "pdf") : undefined,
		sourcesUrl: atcoder.editorialsUrl,
	},
	icpc: {
		isSelfReported: true,
		sourceName: "講評",
		sourcesName: "審判団の講評",
		problemUrl: icpc.problemUrl,
		sourceUrl: (problem, source) => source === "commentary" ? icpc.commentaryUrl(problem) : undefined,
		sourcesUrl: icpc.commentaryUrl,
	},
} as const satisfies Record<string, Site>;

export type SiteId = keyof typeof SITES;

export function isSiteId(id: unknown): id is SiteId {
	return typeof id === "string" && Object.hasOwn(SITES, id);
}

/** 種類ごとのサイト。書いていなければ AtCoder とみなす。 */
export function siteOf({site = "atcoder"}: {readonly site?: SiteId}): Site {
	return SITES[site];
}
