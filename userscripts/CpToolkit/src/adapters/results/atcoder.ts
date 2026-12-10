import {buildAtCoderSubmissionStatusJsonUrl, buildAtCoderSubmissionUrl, safeJsonParse} from "@atcoder-tools/shared";
import {contestIdOf} from "@domain/page/route";
import {isJudging} from "@domain/submission/status";
import type {HttpClient} from "@application/ports/services";
import type {PendingSubmission} from "@application/submission/pending-submissions";
import type {CheckOutcome, ResultSource, SubmissionResult} from "@application/submission/result-source";

const SUBMISSION_ID_PATTERN = /\/submissions\/(\d+)/;

type StatusResponse = {
	readonly Result?: Readonly<Record<string, {readonly Html: string}>>;
	readonly Interval?: number;
};

function parseStatus(html: string): {status: string; metrics: readonly string[]} {
	const page = new DOMParser().parseFromString(`<table><tr>${html}</tr></table>`, "text/html");
	const status = page.querySelector(".label")?.textContent?.trim() ?? "";
	const metrics = [...page.querySelectorAll("td")].slice(1).map((cell) => cell.textContent?.trim() ?? "");
	return {status, metrics};
}

/** 自分の提出一覧から、判定中の提出を集める。 */
function collectPending(contestId: string, now: number): PendingSubmission[] {
	return [...document.querySelectorAll(".table-responsive > table > tbody > tr")].flatMap((row) => {
		const status = row.querySelector(".label")?.textContent?.trim() ?? "";
		const id = [...row.querySelectorAll("a")].map((link) => SUBMISSION_ID_PATTERN.exec(link.href)?.[1]).find(Boolean);
		if (!id || !isJudging(status)) return [];
		return [{id, contestId, taskName: row.querySelectorAll("td")[1]?.textContent?.trim() ?? "", addedAt: now}];
	});
}

export class AtCoderResultSource implements ResultSource {
	readonly site = "atcoder";
	readonly intervalMs = 1000;
	private readonly http: HttpClient;
	private readonly onSubmissionList: () => boolean;

	constructor(http: HttpClient, onSubmissionList: () => boolean) {
		this.http = http;
		this.onSubmissionList = onSubmissionList;
	}

	watch(found: (submissions: readonly PendingSubmission[]) => void): () => void {
		const contestId = contestIdOf(location.pathname);
		if (contestId && this.onSubmissionList() && location.pathname.includes("/submissions/me")) {
			found(collectPending(contestId, Date.now()));
		}
		return () => undefined;
	}

	async check(submissions: readonly PendingSubmission[]): Promise<CheckOutcome> {
		const finished = new Map<string, SubmissionResult>();
		let nextIntervalMs: number | undefined;

		// 結果を読めたら真を返す。ログインが切れると、ログインのページが 200 で返る
		const checkContest = async (contestId: string, waiting: readonly PendingSubmission[]): Promise<boolean> => {
			const url = buildAtCoderSubmissionStatusJsonUrl(contestId, waiting.map((submission) => submission.id));
			const response = await this.http.send({url});
			const {Result: results, Interval: interval} = safeJsonParse<StatusResponse>(response.text, {});
			if (response.status !== 200 || !results) return false;
			for (const {id} of waiting) {
				const html = results[id]?.Html;
				const result = html === undefined ? null : parseStatus(html);
				if (!result || isJudging(result.status)) continue;
				finished.set(id, {verdict: result.status, metrics: result.metrics, url: buildAtCoderSubmissionUrl(contestId, id)});
			}
			if (typeof interval === "number") nextIntervalMs = Math.max(nextIntervalMs ?? 0, interval);
			return waiting.every((submission) => results[submission.id] !== undefined);
		};

		const groups = Map.groupBy(submissions, (submission) => submission.contestId);
		const checks = await Promise.allSettled([...groups].map(([contestId, waiting]) => checkContest(contestId, waiting)));
		const ok = checks.every((result) => result.status === "fulfilled" && result.value);
		return {finished, ok, nextIntervalMs};
	}
}
