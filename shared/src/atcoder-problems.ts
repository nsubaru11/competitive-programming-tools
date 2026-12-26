import {sleep} from "./async";
import {AppError, errorMessage} from "./errors";
import {safeJsonParse} from "./json";

// AtCoder Problems（https://kenkoooo.com/atcoder/）の API から、ブラウザで読む処理。

const BASE = "https://kenkoooo.com/atcoder";

/** 1秒より長く空けるという API の決まりに合わせた、リクエストの間隔（ミリ秒）。 */
const INTERVAL = 1100;

/** 提出の API が1回に返す件数の上限。 */
const PAGE_SIZE = 500;

/** 接続できないときに、AppError に付ける code。応答があった失敗とは、利用者が確かめることが違う。 */
export const PROBLEMS_DISCONNECTED = "DISCONNECTED";

/** 提出のうち、使う項目。 */
export type ProblemsSubmission = {
	readonly id: number;
	/** 提出した時刻。UNIX 時間（秒）。 */
	readonly epoch_second: number;
	readonly problem_id: string;
	readonly contest_id: string;
	readonly result: string;
};

export type ProblemsSubmissionPage = {
	/** 古い順。 */
	readonly submissions: readonly ProblemsSubmission[];
	/** 続きが無く、今までの提出をすべて読めたか。 */
	readonly isLast: boolean;
};

/** 読み取りの窓口。もう一度試すと直ることがある失敗は、retryable の AppError にする。 */
export interface ProblemsReader {
	/** path の一覧を読む。 */
	readArray<T>(path: string, signal: AbortSignal): Promise<readonly T[]>;

	/** 指定した時刻以後の提出。多いときは、古いほうから途中まで。 */
	submissions(user: string, from: number, signal: AbortSignal): Promise<ProblemsSubmissionPage>;
}

async function readArray<T>(path: string, signal: AbortSignal): Promise<readonly T[]> {
	let response: Response;
	let text: string;
	try {
		response = await fetch(`${BASE}/${path}`, {signal});
		text = await response.text();
	} catch (error) {
		throw new AppError("external", `Could not connect to AtCoder Problems: ${errorMessage(error)}`, {code: PROBLEMS_DISCONNECTED, retryable: true, cause: error});
	}
	const {ok, status} = response;
	if (!ok) throw new AppError("external", `AtCoder Problems responded with ${status}`, {retryable: status === 429 || status >= 500});
	const body = safeJsonParse<unknown>(text, null);
	if (!Array.isArray(body)) throw new AppError("external", "AtCoder Problems returned an unexpected response");
	return body as T[];
}

/** リクエストは1つずつ、間隔を空けて送る。 */
export function createProblemsReader(interval = INTERVAL): ProblemsReader {
	let previous: Promise<unknown> = Promise.resolve();
	const readNext = <T>(path: string, signal: AbortSignal): Promise<readonly T[]> => {
		const result = previous.then(() => readArray<T>(path, signal));
		// 失敗や中止の後も、次のリクエストまでの間隔は空ける
		previous = result.catch(() => null).then(() => sleep(interval));
		return result;
	};
	return {
		readArray: readNext,
		submissions: async (user, from, signal) => {
			const submissions = await readNext<ProblemsSubmission>(`atcoder-api/v3/user/submissions?user=${encodeURIComponent(user)}&from_second=${from}`, signal);
			return {submissions, isLast: submissions.length < PAGE_SIZE};
		},
	};
}

/** 読めなかった原因と、利用者が次にすること。 */
export function explainProblemsFailure(error: unknown): {readonly cause: string; readonly next: string} {
	if (!(error instanceof AppError && error.retryable)) return {cause: "記録を読めませんでした。", next: "ページを再読み込みしても続くときは、GitHub の Issue で知らせてください。"};
	if (error.code === PROBLEMS_DISCONNECTED) return {cause: "AtCoder Problems に接続できませんでした。", next: "ネットワークを確かめて、もう一度お試しください。"};
	return {cause: "AtCoder Problems が混み合っているか、障害が起きています。", next: "時間を置いて、もう一度お試しください。"};
}
