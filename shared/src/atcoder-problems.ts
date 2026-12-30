import {AppError, errorMessage} from "./errors";
import {safeJsonParse} from "./json";
import {SharedDeadline, withTabLock} from "./tab-lock";

// AtCoder Problems（https://kenkoooo.com/atcoder/）の API から、ブラウザで読む処理。

const BASE = "https://kenkoooo.com/atcoder";

/** 1秒より長く空けるという API の決まりに合わせた、リクエストの間隔（ミリ秒）。 */
const INTERVAL = 1100;

/** 提出の API が1回に返す件数の上限。 */
const PAGE_SIZE = 500;

/** 接続できないときに、AppError に付ける code。応答があった失敗とは、利用者が確かめることが違う。 */
export const PROBLEMS_DISCONNECTED = "DISCONNECTED";

/** ID の大文字と小文字が違うときに、AppError に付ける code。hint に正しい ID を書く。 */
export const WRONG_USER_CASE = "WRONG_USER_CASE";

/** 提出のうち、使う項目。 */
export type ProblemsSubmission = {
	readonly id: number;
	/** 提出した時刻。UNIX 時間（秒）。 */
	readonly epoch_second: number;
	readonly problem_id: string;
	readonly contest_id: string;
	readonly result: string;
	/** 提出した人の ID。求めたときの表記ではなく、正しい表記で返る。 */
	readonly user_id: string;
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

const LOCK_NAME = "cp-tools:atcoder-problems";

/** Retry-After は秒数または HTTP の日付。 */
function retryAt(response: Response): number {
	const value = response.headers.get("Retry-After")?.trim();
	if (!value) return 0;
	const time = /^\d+$/.test(value) ? Date.now() + Number(value) * 1000 : Date.parse(value);
	return Number.isFinite(time) ? time : 0;
}

async function waitUntil(time: number, signal: AbortSignal): Promise<void> {
	while (time > Date.now()) {
		signal.throwIfAborted();
		await new Promise<void>((resolve, reject) => {
			const abort = (): void => {
				clearTimeout(timer);
				reject(signal.reason);
			};
			const timer = setTimeout(() => {
				signal.removeEventListener("abort", abort);
				resolve();
			}, Math.min(time - Date.now(), 2_147_483_647));
			signal.addEventListener("abort", abort, {once: true});
		});
	}
}

/** 1要求ずつロックし、ページ送りや再試行の間に別のタブも読めるようにする。 */
export function createProblemsReader(interval = INTERVAL): ProblemsReader {
	let previous: Promise<unknown> = Promise.resolve();
	const deadline = new SharedDeadline(LOCK_NAME);
	const read = async <T>(path: string, signal: AbortSignal): Promise<readonly T[]> => {
		await waitUntil(deadline.read(), signal);
		signal.throwIfAborted();
		// 応答を受け取る前にタブが閉じても、送信からの間隔は空ける。
		deadline.save(Date.now() + interval);
		let response: Response | undefined;
		let text: string;
		try {
			response = await fetch(`${BASE}/${path}`, {signal});
			text = await response.text();
		} catch (error) {
			throw new AppError("external", `Could not connect to AtCoder Problems: ${errorMessage(error)}`, {code: PROBLEMS_DISCONNECTED, retryable: true, cause: error});
		} finally {
			const next = Math.max(Date.now() + interval, response ? retryAt(response) : 0);
			// 保存できない場合も、ロックがあれば解放を待たせて別タブへの間隔を守る。
			if (!deadline.save(next) && globalThis.navigator?.locks) await waitUntil(next, new AbortController().signal);
		}
		const {ok, status} = response;
		if (!ok) throw new AppError("external", `AtCoder Problems responded with ${status}`, {retryable: status === 429 || status >= 500});
		const body = safeJsonParse<unknown>(text, null);
		if (!Array.isArray(body)) throw new AppError("external", "AtCoder Problems returned an unexpected response");
		return body as T[];
	};
	const readNext = <T>(path: string, signal: AbortSignal): Promise<readonly T[]> => {
		const result = previous.then(() => withTabLock(LOCK_NAME, () => read<T>(path, signal), signal));
		previous = result.catch(() => null);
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

export function isWrongUserCase(error: unknown): error is AppError {
	return error instanceof AppError && error.code === WRONG_USER_CASE;
}

/** 読めなかった原因と、利用者が次にすること。detail は、最後に添える調査用の文で、無ければ空の文字列。 */
export function explainProblemsFailure(error: unknown): {readonly cause: string; readonly next: string; readonly detail: string} {
	if (isWrongUserCase(error)) return {cause: "ID の大文字と小文字が違います。", next: error.hint ?? "", detail: ""};
	const detail = `（${errorMessage(error)}）`;
	if (!(error instanceof AppError && error.retryable)) return {cause: "記録を読めませんでした。", next: "ページを再読み込みしても続くときは、GitHub の Issue で知らせてください。", detail};
	if (error.code === PROBLEMS_DISCONNECTED) return {cause: "AtCoder Problems に接続できませんでした。", next: "ネットワークを確かめて、もう一度お試しください。", detail};
	return {cause: "AtCoder Problems が混み合っているか、障害が起きています。", next: "時間を置いて、もう一度お試しください。", detail};
}
