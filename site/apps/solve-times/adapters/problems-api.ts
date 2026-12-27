import {createProblemsReader} from "@cp-tools/shared/site";
import type {ProblemsApi} from "../load-user";

/** AtCoder の成績のうち、計算に使う項目。 */
type HistoryEntry = {
	/** `abc300.contest.atcoder.jp` の形。 */
	readonly ContestScreenName: string;
	readonly StartTime: string;
	readonly EndTime: string;
	readonly IsRated: boolean;
};

/** AtCoder Problems から読む。interval は、リクエストの間隔（ミリ秒）。 */
export function createProblemsApi(interval?: number): ProblemsApi {
	const reader = createProblemsReader(interval);
	return {
		attended: async (user, signal) => {
			const history = await reader.readArray<HistoryEntry>(`proxy/users/${encodeURIComponent(user)}/history/json`, signal);
			return history.map(({ContestScreenName: name, StartTime: start, EndTime: end, IsRated: rated}) => ({
				id: name.replace(/\..*$/, ""),
				start: Date.parse(start) / 1000,
				end: Date.parse(end) / 1000,
				rated,
			}));
		},
		submissions: reader.submissions,
	};
}
