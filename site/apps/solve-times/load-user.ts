import {readHistory, type CachedUser, type HistoryReading, type ProblemsReader, type SubmissionHistory, type UserCache} from "@cp-tools/shared/site";
import {weekdayContests} from "./domain/awc";
import {contestKind, type Contest} from "./domain/contest";
import {hasSolves, recordOf, type Submission, type UserRecords} from "./domain/record";

/** 成績と提出の取得元。もう一度試すと直ることがある失敗は、retryable の AppError にする。 */
export interface ProblemsApi extends Pick<ProblemsReader, "submissions"> {
	/** 成績に載っているコンテスト。 */
	attended(user: string, signal: AbortSignal): Promise<readonly Contest[]>;
}

/** 1人分の、成績にある対象のコンテスト。 */
export type AttendedContests = CachedUser & {readonly contests: readonly Contest[]};

export type Progress = {
	readonly data: UserRecords;
	/** 提出をどこまで読んだか。提出を読み始める前は null。 */
	readonly reading: HistoryReading | null;
};

/** isFound は、提出が1件でもあるか。 */
export type LoadedUser = UserRecords & {readonly isFound: boolean};

export type LoadOptions = {
	readonly api: ProblemsApi;
	readonly contests: UserCache<AttendedContests>;
	readonly histories: UserCache<SubmissionHistory>;
	readonly signal: AbortSignal;
	readonly onProgress: (progress: Progress) => void;
};

/**
 * 提出のある時刻までに終わった回の記録を求める。
 * AWC は出たかどうかが成績から分からないので、日程から求め、1問も解いていない回を除く。
 */
function recordsOf(attended: readonly Contest[], {user, until, submissions}: SubmissionHistory): UserRecords {
	const byContest = new Map<string, Submission[]>();
	for (const submission of submissions) {
		const own = byContest.get(submission.contest_id);
		if (own) own.push(submission);
		else byContest.set(submission.contest_id, [submission]);
	}
	const records = [...attended.filter(({end}) => end <= until), ...weekdayContests(until)]
		.toSorted((a, b) => a.start - b.start)
		.map(contest => recordOf(contest, byContest.get(contest.id) ?? []))
		.filter(({id, solves}) => solves.length > 0 || contestKind(id) !== "AWC");
	return {user, fetchedAt: until, records};
}

/** 保存してあるデータで先に記録を求め、新しい提出だけを読み足す。途中の記録も onProgress に渡す。渡すのは、提出がある人の記録だけ。 */
export async function loadUser(user: string, {api, contests, histories, signal, onProgress}: LoadOptions): Promise<LoadedUser> {
	const savedHistory = histories.get(user);
	/** 保存してある提出から求めた記録を渡す。まだ読み終えていないので、解いた記録が無いことは伝えない。 */
	const showSaved = (attended: readonly Contest[]): void => {
		if (!savedHistory) return;
		const data = recordsOf(attended, savedHistory);
		if (hasSolves(data)) onProgress({data, reading: null});
	};
	// 成績を保存していなくても、AWC の記録は提出だけで求められる
	showSaved(contests.get(user)?.contests ?? []);
	const now = Math.floor(Date.now() / 1000);
	const attended = (await api.attended(user, signal)).filter(({id, end}) => contestKind(id) !== null && end <= now);
	if (attended.length > 0) contests.set({user, until: now, contests: attended});
	// この後で提出を読めなくても、新しい成績を表示に反映する
	showSaved(attended);
	const history = await readHistory(user, {reader: api, cache: histories, signal, onProgress: (partial, reading) => onProgress({data: recordsOf(attended, partial), reading})});
	return {...recordsOf(attended, history), isFound: history.submissions.length > 0};
}
