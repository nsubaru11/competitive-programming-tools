import {sleep} from "@cp-tools/shared";
import type {Submission} from "../domain/record";
import type {ProblemsApi} from "../load-user";

const BASE = "https://kenkoooo.com/atcoder";

/** 1秒より長く空けるという API の決まりに合わせた、要求の間隔（ミリ秒）。 */
const INTERVAL = 1100;

/** 提出の API が1回に返す件数の上限。 */
const PAGE_SIZE = 500;

/** AtCoder の成績のうち、計算に使う項目。 */
type HistoryEntry = {
	/** `abc300.contest.atcoder.jp` の形。 */
	readonly ContestScreenName: string;
	readonly StartTime: string;
	readonly EndTime: string;
	readonly IsRated: boolean;
};

async function readArray<T>(path: string, signal: AbortSignal): Promise<readonly T[]> {
	const response = await fetch(`${BASE}/${path}`, {signal});
	if (!response.ok) throw new Error(`AtCoder Problems responded with ${response.status}`);
	const body: unknown = await response.json();
	if (!Array.isArray(body)) throw new Error("AtCoder Problems returned an unexpected response");
	return body as T[];
}

/** AtCoder Problems から読む。要求は1つずつ、間隔を空けて送る。 */
export function createProblemsApi(interval = INTERVAL): ProblemsApi {
	let previous: Promise<unknown> = Promise.resolve();
	const getArray = <T>(path: string, signal: AbortSignal): Promise<readonly T[]> => {
		const result = previous.then(() => readArray<T>(path, signal));
		// 失敗や中止の後も、次の要求までの間隔は空ける
		previous = result.catch(() => null).then(() => sleep(interval));
		return result;
	};
	return {
		attended: async (user, signal) => {
			const history = await getArray<HistoryEntry>(`proxy/users/${encodeURIComponent(user)}/history/json`, signal);
			return history.map(({ContestScreenName: name, StartTime: start, EndTime: end, IsRated: rated}) => ({
				id: name.replace(/\..*$/, ""),
				start: Date.parse(start) / 1000,
				end: Date.parse(end) / 1000,
				rated,
			}));
		},
		submissions: async (user, from, signal) => {
			const submissions = await getArray<Submission>(`atcoder-api/v3/user/submissions?user=${encodeURIComponent(user)}&from_second=${from}`, signal);
			return {submissions, isLast: submissions.length < PAGE_SIZE};
		},
	};
}
