import {weekdayContests} from "./domain/awc";
import {contestKind, type Contest} from "./domain/contest";
import {hasSolves, type ContestRecord, type Submission, type UserRecords} from "./domain/record";
import {RecordReader} from "./domain/record-reader";

/** 提出の反映の遅れとジャッジのやり直しに備えて、終わったばかりの回を次の取得で読み直す期間（秒）。 */
const RECHECK = 3 * 24 * 60 * 60;

export type SubmissionPage = {
	/** 古い順。 */
	readonly submissions: readonly Submission[];
	/** 続きが無く、今までの提出をすべて読めたか。 */
	readonly isLast: boolean;
};

/** 取得元に接続できないときに、AppError に付ける code。応答があった失敗とは、利用者が確かめることが違う。 */
export const DISCONNECTED = "DISCONNECTED";

/** 成績と提出の取得元。もう一度試すと直ることがある失敗は、retryable の AppError にする。 */
export interface ProblemsApi {
	/** 成績に載っているコンテスト。 */
	attended(user: string, signal: AbortSignal): Promise<readonly Contest[]>;

	/** 指定した時刻以後の提出。多いときは、古いほうから途中まで。 */
	submissions(user: string, from: number, signal: AbortSignal): Promise<SubmissionPage>;
}

/** 検索したユーザーの記録の保存先。 */
export interface UserStore {
	get(user: string): UserRecords | null;

	/** 保存できなければ、何もしない。 */
	set(data: UserRecords): void;

	/** 保存してあるユーザーの名前。最近取得した順。 */
	users(): readonly string[];
}

export type Progress = {
	readonly data: UserRecords;
	/** どの時刻の提出まで読んだかと、最初の回から今までのうちの割合（0〜1）。提出を読み始める前は null。 */
	readonly reading: {readonly until: number; readonly ratio: number} | null;
};

export type LoadOptions = {
	readonly api: ProblemsApi;
	readonly store: UserStore;
	readonly signal: AbortSignal;
	readonly onProgress: (progress: Progress) => void;
};

const byStart = (a: Contest, b: Contest): number => a.start - b.start;
const isWeekday = ({id}: Contest): boolean => contestKind(id) === "AWC";

/**
 * 保存してある記録に、まだ読んでいない回だけを足す。途中の記録も、保存してから onProgress に渡す。
 * ABC、ARC、AGC は成績にある回だけを読み、回と回の間の練習の提出は飛ばす。
 * AWC は出たかどうかが成績から分からないので、始まってからの提出をすべて読む。
 */
export async function loadUser(user: string, {api, store, signal, onProgress}: LoadOptions): Promise<UserRecords> {
	const saved = store.get(user);
	if (saved) onProgress({data: saved, reading: null});
	const now = Math.floor(Date.now() / 1000);
	const attended = (await api.attended(user, signal)).filter(contest => contestKind(contest.id) !== null && contest.end <= now);
	const contests = [...attended, ...weekdayContests(now)].toSorted(byStart);

	const savedRecords = new Map(saved?.records.map(record => [record.id, record]));
	// 出なかった AWC は記録を残さないので、記録が無くても読み終えている
	const isRead = (contest: Contest): boolean => saved !== null && contest.end <= saved.readUntil && (savedRecords.has(contest.id) || isWeekday(contest));
	const reader = new RecordReader(contests.filter(contest => !isRead(contest)));
	// 読み直す回も、読み終えるまでは前の記録を見せておく。Rated かどうかは後から変わることがあるので、成績のほうを使う
	const records = new Map<string, ContestRecord>(contests.flatMap(contest => {
		const record = savedRecords.get(contest.id);
		return record ? [[contest.id, {...record, ...contest}] as const] : [];
	}));

	const origin = reader.position;
	const save = (): UserRecords => {
		const data = {user, fetchedAt: now, readUntil: Math.min(now - RECHECK, reader.next?.start ?? now), records: [...records.values()].toSorted(byStart)};
		// 1問も解いていなければ保存しない。打ち間違えた ID を候補に残さず、ID を変えた直後の空の結果も覚えないため
		if (hasSolves(data)) store.set(data);
		return data;
	};
	while (reader.next) {
		const {submissions, isLast} = await api.submissions(user, reader.position, signal);
		for (const record of reader.add(submissions, isLast ? now : submissions.at(-1)!.epoch_second)) {
			if (record.solves.length > 0 || !isWeekday(record)) records.set(record.id, record);
			else records.delete(record.id);
		}
		// 読み終えた回までを保存するので、途中で閉じても次は続きから読める
		onProgress({data: save(), reading: {until: reader.position, ratio: (reader.position - origin) / (now - origin)}});
	}
	return save();
}
