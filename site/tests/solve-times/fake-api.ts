import type {ProblemsSubmission} from "@cp-tools/shared/site";
import type {Contest} from "../../apps/solve-times/domain/contest";
import type {ProblemsApi} from "../../apps/solve-times/load-user";

/** AtCoder Problems の代わりに返すデータ。テストの途中で入れ替えてよい。 */
export type FakeData = {
	attended: readonly Contest[];
	/** 古い順。 */
	submissions: readonly ProblemsSubmission[];
};

export type FakeApi = ProblemsApi & {
	/** 提出を求められたときの、開始の時刻。 */
	readonly requests: number[];
};

export function createFakeApi(data: FakeData, pageSize = 500): FakeApi {
	const requests: number[] = [];
	return {
		requests,
		attended: async () => data.attended,
		submissions: async (_user, from) => {
			requests.push(from);
			const rest = data.submissions.filter(({epoch_second: time}) => time >= from);
			return {submissions: rest.slice(0, pageSize), isLast: rest.length < pageSize};
		},
	};
}

export function submission(id: number, time: number, contest: string, letter: string, result: string): ProblemsSubmission {
	return {id, epoch_second: time, problem_id: `${contest}_${letter}`, contest_id: contest, result, user_id: "someone"};
}
