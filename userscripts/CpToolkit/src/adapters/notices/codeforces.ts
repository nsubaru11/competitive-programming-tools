// Codeforces の判定の通知（画面の隅の「Accepted」などの枠）を読み取る。枠には判定の文だけがあるので、
// 問題名、実行時間、メモリは、自分の提出一覧のページから読んで足す。

import {sleep} from "@cp-tools/shared";
import type {HttpClient} from "@application/ports/services";
import type {SubmissionResult} from "@application/submission/result-source";
import type {SiteNotice, SiteNoticeSource} from "@application/submission/site-notice";
import {watchNotices, withFallback} from "./observe";

/** 通知の文（英語の表示）の始まりと、短い形の判定。当てはまらない通知は、判定の通知ではないとみなす。 */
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
/** 通知と対応させるのは、一覧の新しい方からこの件数まで。それより前の提出は、通知の提出とみなさない。 */
const RECENT_ROWS = 5;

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
 * 通知と同じ判定の、いちばん新しい提出の行を返す。見るのは新しい方から {@link RECENT_ROWS} 件で、通知に使った提出は飛ばす。
 * 通知の文にテストの番号や得点（note）があれば、行の判定の文にも同じものがある行に限る。
 * それより新しい提出が判定中なら、一覧がまだ追いついていない可能性があるので、取り違えないように null を返す。
 */
function findRow(page: Document, verdict: string, note: string, used: ReadonlySet<string>): Element | null {
	// note は英字、数字、空白だけなので、そのまま正規表現にできる。「test 5」が「pretest 5」や「test 50」に当たらないようにする
	const notePattern = note ? new RegExp(`\\b${note}\\b`, "i") : null;
	for (const row of [...page.querySelectorAll("tr[data-submission-id]")].slice(0, RECENT_ROWS)) {
		const wrapper = row.querySelector(".submissionVerdictWrapper");
		const code = wrapper?.getAttribute("submissionverdict");
		if (!code || PENDING_VERDICTS.has(code)) return null;
		if (used.has(row.getAttribute("data-submission-id") ?? "") || (VERDICTS[code] ?? code) !== verdict) continue;
		if (!notePattern || notePattern.test(wrapper?.textContent ?? "")) return row;
	}
	return null;
}

/** Codeforces が画面の隅に出す判定の通知。通知に提出の番号が無いので、利用者の提出の一覧から同じ判定の提出を探す。 */
export class CodeforcesNoticeSource implements SiteNoticeSource {
	private readonly http: HttpClient;
	private readonly retryDelays: readonly number[];
	/** 通知に使った提出の番号。同じ判定が続いても、同じ提出を二度使わない。 */
	private readonly used = new Set<string>();

	constructor(http: HttpClient, retryDelays: readonly number[] = RETRY_DELAYS_MS) {
		this.http = http;
		this.retryDelays = retryDelays;
	}

	watch(found: (notice: SiteNotice) => void, replaces: () => boolean): () => void {
		return watchNotices(".jGrowl-notification", notice => {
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
			if (delay > 0) await sleep(delay);
			const response = await this.http.send({url});
			if (response.status !== 200) continue;
			const row = findRow(new DOMParser().parseFromString(response.text, "text/html"), verdict, note, this.used);
			if (!row) continue;
			this.used.add(row.getAttribute("data-submission-id") ?? "");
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
