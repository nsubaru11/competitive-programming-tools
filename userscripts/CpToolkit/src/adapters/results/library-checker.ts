import {safeJsonParse} from "@cp-tools/shared";
import type {SubmissionTarget} from "@domain/page/route";
import type {HttpClient, Ticker} from "@application/ports/services";
import type {PendingSubmission} from "@application/submission/pending-submissions";
import type {CheckOutcome, ResultSource, SubmissionResult} from "@application/submission/result-source";
import {findSubmitButton} from "@adapters/page/submission-form";
import {readAll} from "./read-all";
import {onSubmitClick} from "./submit-click";

/** data/judges/library-checker.yaml の connect と同じホスト。 */
const API_URL = "https://v3.api.judge.yosupo.jp";
const SUBMISSION_PATH = /^\/submission\/(\d+)\/?$/;
/**
 * 判定が終わったことを表す状態。ほかの状態(待ち行列の WJ、判定を始めた直後の「-」、Fetching、Compiling、「3/20」など)は、
 * すべて判定中として扱う。判定サーバーは途中の状態を3秒ごとにしか保存しないので、「-」のまま数秒たつことがある。
 * 一覧は、サイトの判定の説明(JudgeStatusList)と判定サーバー(judge/judge.go、judge/submission.go)にある状態。
 */
const FINAL_STATUSES: ReadonlySet<string> = new Set(["AC", "WA", "RE", "TLE", "MLE", "PE", "Fail", "CE", "ICE", "IE", "ITLE", "Unknown"]);
const URL_CHECK_INTERVAL_MS = 500;
/** 提出ボタンを押してから、提出のページへ移るのを待つ時間。 */
const NAVIGATION_TIMEOUT_MS = 60_000;

type Overview = {
	readonly status?: string;
	readonly problem_title?: string;
	/** 秒。 */
	readonly time?: number;
	/** バイト。 */
	readonly memory?: number;
};

/** Library Checker の提出の結果。提出を移動先の URL で見つけ、API で結果を読む。 */
export class LibraryCheckerResultSource implements ResultSource {
	readonly site = "libraryChecker";
	readonly intervalMs = 2000;
	/** API は別のホストにあるので、userscript の通信を使う。 */
	private readonly http: HttpClient;
	private readonly ticker: Ticker;
	private readonly target: SubmissionTarget;

	constructor(http: HttpClient, ticker: Ticker, target: SubmissionTarget) {
		this.http = http;
		this.ticker = ticker;
		this.target = target;
	}

	/** 提出すると、ページを読み込み直さずに提出のページへ移る。移った先の番号を登録する。 */
	watch(found: (submissions: readonly PendingSubmission[]) => void): () => void {
		let stopWaiting: (() => void) | null = null;
		const stop = (): void => {
			stopWaiting?.();
			stopWaiting = null;
		};
		const unsubscribe = onSubmitClick(clicked => findSubmitButton(this.target)?.contains(clicked) === true, () => {
			stop();
			const clickedAt = Date.now();
			stopWaiting = this.ticker.start(URL_CHECK_INTERVAL_MS, () => {
				const id = SUBMISSION_PATH.exec(location.pathname)?.[1];
				if (id) found([{id, contestId: "", taskName: "", addedAt: Date.now()}]);
				if (id || Date.now() - clickedAt > NAVIGATION_TIMEOUT_MS) stop();
			});
		});
		return () => {
			unsubscribe();
			stop();
		};
	}

	async check(submissions: readonly PendingSubmission[]): Promise<CheckOutcome> {
		const finished = new Map<string, SubmissionResult>();
		const checkOne = async ({id}: PendingSubmission): Promise<boolean> => {
			const response = await this.http.send({url: `${API_URL}/submissions/${encodeURIComponent(id)}`});
			const {overview} = safeJsonParse<{overview?: Overview}>(response.text, {});
			if (response.status !== 200 || !overview) return false;
			const {status = "", problem_title: title, time, memory} = overview;
			if (!FINAL_STATUSES.has(status)) return true;
			finished.set(id, {
				verdict: status,
				...(title !== undefined && {title}),
				metrics: [
					...(time !== undefined && time >= 0 ? [`${Math.round(time * 1000)} ms`] : []),
					...(memory !== undefined && memory >= 0 ? [`${Math.round(memory / 1024)} KiB`] : []),
				],
				url: `https://judge.yosupo.jp/submission/${encodeURIComponent(id)}`,
			});
			return true;
		};
		return {finished, ok: await readAll(submissions, checkOne)};
	}
}
