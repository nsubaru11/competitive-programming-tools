// Codeforces の判定の通知(画面の隅の「Accepted」などの枠)を読み取る。枠には判定の文だけがあるので、
// 問題名、実行時間、メモリは、自分の提出一覧のページから読んで足す。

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
/** 提出一覧の行の判定を、ほかのサイトと同じ短い形にする。 */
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
/** 判定が出る前の値。 */
const PENDING_VERDICTS = new Set(["TESTING", "SUBMITTED"]);
/** 通知が出てから読むまでの待ち時間。一覧がまだ判定中のことがあるので、間を空けて読み直す。 */
const RETRY_DELAYS_MS = [0, 1500, 3000];

/** ログイン中の利用者の名前。ログインしていなければ null。 */
function currentHandle(): string | null {
	const href = document.querySelector('.lang-chooser a[href^="/profile/"]')?.getAttribute("href");
	return href ? href.slice("/profile/".length) : null;
}

/** 通知の文にある、何番目のテストで失敗したかや得点。 */
function noteOf(notice: string): string {
	const test = /on (pre)?test (\d+)/i.exec(notice);
	if (test) return `${test[1] ? "pretest" : "test"} ${test[2]}`;
	if (/^pretests passed/i.test(notice)) return "pretests";
	return /\d+ points?/i.exec(notice)?.[0] ?? "";
}

function textOf(row: Element, selector: string): string {
	return row.querySelector(selector)?.textContent?.replace(/\s+/g, " ").trim() ?? "";
}

/**
 * 通知と同じ判定の、いちばん新しい提出の行を返す。それより新しい提出が判定中なら、
 * 一覧がまだ追いついていない可能性があるので、取り違えないように null を返す。
 */
function findRow(page: Document, verdict: string): Element | null {
	for (const row of page.querySelectorAll("tr[data-submission-id]")) {
		const code = row.querySelector(".submissionVerdictWrapper")?.getAttribute("submissionverdict");
		if (!code || PENDING_VERDICTS.has(code)) return null;
		if ((VERDICTS[code] ?? code) === verdict) return row;
	}
	return null;
}

export class CodeforcesNoticeSource implements SiteNoticeSource {
	private readonly http: HttpClient;
	private readonly retryDelays: readonly number[];

	constructor(http: HttpClient, retryDelays: readonly number[] = RETRY_DELAYS_MS) {
		this.http = http;
		this.retryDelays = retryDelays;
	}

	watch(found: (result: Promise<SubmissionResult>) => void, replaces: () => boolean): () => void {
		return watchNotices(".jGrowl-notification", (notice) => {
			const text = notice.querySelector(".message")?.textContent?.trim() ?? "";
			const verdict = NOTICE_TEXTS.find(([pattern]) => pattern.test(text))?.[1];
			if (!verdict) return null;
			const handle = currentHandle();
			const fallback = {verdict, title: text, metrics: [], url: `${location.origin}/submissions/${handle ?? ""}`};
			return withFallback(handle ? this.read(handle, verdict, noteOf(text)) : Promise.resolve(null), fallback);
		}, found, replaces);
	}

	private async read(handle: string, verdict: string, note: string): Promise<SubmissionResult | null> {
		const url = `${location.origin}/submissions/${encodeURIComponent(handle)}`;
		for (const delay of this.retryDelays) {
			if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
			const response = await this.http.send({url});
			if (response.status !== 200) continue;
			const row = findRow(new DOMParser().parseFromString(response.text, "text/html"), verdict);
			if (!row) continue;
			const link = row.querySelector(".id-cell a")?.getAttribute("href");
			return {
				verdict,
				title: textOf(row, "td[data-problemid]"),
				metrics: [note, textOf(row, ".time-consumed-cell"), textOf(row, ".memory-consumed-cell")].filter(Boolean),
				url: link ? new URL(link, location.origin).href : url,
			};
		}
		return null;
	}
}
