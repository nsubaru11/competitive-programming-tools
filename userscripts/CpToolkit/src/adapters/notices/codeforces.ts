// Codeforces の判定の通知(画面の隅の「Accepted」などの枠)を読み取る。枠には判定の文だけがあるので、
// 問題名と実行時間は、提出の記録を1回だけ読んで足す。

import {safeJsonParse} from "@atcoder-tools/shared";
import type {HttpClient} from "@application/ports/services";
import type {SubmissionResult} from "@application/submission/result-source";
import type {SiteNoticeSource} from "@application/submission/site-notice";
import {watchNotices, withFallback} from "./observe";

/** 通知の文(英語の表示)の始まりと、短い形の判定。当てはまらない通知は、判定の通知ではないとみなす。 */
const NOTICE_TEXTS: readonly (readonly [RegExp, string])[] = [
	[/^(?:accepted|perfect result|happy new year|pretests passed)/i, "AC"],
	[/^(?:partial|\d+ points?\b)/i, "PT"],
	[/^wrong answer/i, "WA"],
	[/^time limit exceeded/i, "TLE"],
	[/^memory limit exceeded/i, "MLE"],
	[/^runtime error/i, "RE"],
	[/^compilation error/i, "CE"],
	[/^idleness limit exceeded/i, "ILE"],
	[/^presentation error/i, "PE"],
	[/^hacked/i, "HACK"],
	[/^skipped/i, "SKIP"],
	[/^rejected/i, "REJ"],
	[/^security violated/i, "SV"],
];
/** API の判定を、ほかのサイトと同じ短い形にする。 */
const VERDICTS: Readonly<Record<string, string>> = {
	OK: "AC",
	WRONG_ANSWER: "WA",
	TIME_LIMIT_EXCEEDED: "TLE",
	MEMORY_LIMIT_EXCEEDED: "MLE",
	RUNTIME_ERROR: "RE",
	COMPILATION_ERROR: "CE",
	IDLENESS_LIMIT_EXCEEDED: "ILE",
	PRESENTATION_ERROR: "PE",
	PARTIAL: "PT",
	CHALLENGED: "HACK",
	SKIPPED: "SKIP",
	REJECTED: "REJ",
	SECURITY_VIOLATED: "SV",
};
/** 判定が出る前の値。判定の項目そのものが無いこともある。 */
const PENDING_VERDICTS = new Set(["TESTING", "SUBMITTED"]);
/** 通知の判定を、直近の提出の中から探す件数。 */
const RECENT_COUNT = 10;
/** これ以上の番号のコンテストは、ジムのページにある。 */
const FIRST_GYM_ID = 100_000;

type ApiSubmission = {
	readonly id: number;
	readonly contestId?: number;
	readonly problem: {readonly index: string; readonly name: string};
	readonly verdict?: string;
	readonly testset?: string;
	readonly passedTestCount: number;
	readonly timeConsumedMillis: number;
	readonly memoryConsumedBytes: number;
	readonly points?: number;
};

type ApiResponse = {readonly status?: string; readonly result?: readonly ApiSubmission[]};

/** ログイン中の利用者の名前。ログインしていなければ null。 */
function currentHandle(): string | null {
	const href = document.querySelector('.lang-chooser a[href^="/profile/"]')?.getAttribute("href");
	return href ? href.slice("/profile/".length) : null;
}

function toResult(submission: ApiSubmission, verdict: string): SubmissionResult {
	const notes: string[] = [];
	if (verdict === "PT" && submission.points !== undefined) notes.push(`${submission.points} points`);
	else if (verdict === "AC" && submission.testset === "PRETESTS") notes.push("pretests");
	else if (verdict !== "AC" && verdict !== "CE" && verdict !== "SKIP") notes.push(`test ${submission.passedTestCount + 1}`);
	const {contestId = 0, id, problem} = submission;
	const kind = contestId >= FIRST_GYM_ID ? "gym" : "contest";
	return {
		verdict,
		title: `${problem.index} - ${problem.name}`,
		metrics: [...notes, `${submission.timeConsumedMillis} ms`, `${Math.round(submission.memoryConsumedBytes / 1024)} KiB`],
		url: `${location.origin}/${kind}/${contestId}/submission/${id}`,
	};
}

export class CodeforcesNoticeSource implements SiteNoticeSource {
	private readonly http: HttpClient;

	constructor(http: HttpClient) {
		this.http = http;
	}

	watch(found: (result: Promise<SubmissionResult>) => void): () => void {
		return watchNotices(".jGrowl-notification", (notice) => {
			const text = notice.querySelector(".message")?.textContent?.trim() ?? "";
			const verdict = NOTICE_TEXTS.find(([pattern]) => pattern.test(text))?.[1];
			if (!verdict) return null;
			const handle = currentHandle();
			const fallback = {verdict, title: text, metrics: [], url: `${location.origin}/submissions/${handle ?? ""}`};
			return withFallback(handle ? this.read(handle, verdict) : Promise.resolve(null), fallback);
		}, found);
	}

	/**
	 * 通知と同じ判定の、いちばん新しい提出を返す。それより新しい提出が判定中なら、
	 * 記録がまだ追いついていない可能性があるので、取り違えないように null を返す。
	 */
	private async read(handle: string, verdict: string): Promise<SubmissionResult | null> {
		const url = `${location.origin}/api/user.status?handle=${encodeURIComponent(handle)}&from=1&count=${RECENT_COUNT}`;
		const response = await this.http.send({url});
		const {status, result} = safeJsonParse<ApiResponse>(response.text, {});
		if (response.status !== 200 || status !== "OK" || !result) return null;
		for (const submission of result) {
			if (!submission.verdict || PENDING_VERDICTS.has(submission.verdict)) return null;
			if ((VERDICTS[submission.verdict] ?? submission.verdict) === verdict) return toResult(submission, verdict);
		}
		return null;
	}
}
