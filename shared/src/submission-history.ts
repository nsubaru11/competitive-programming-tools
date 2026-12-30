import {type ProblemsReader, type ProblemsSubmission, WRONG_USER_CASE} from "./atcoder-problems";
import {AppError} from "./errors";
import {type CachedUser, createUserCache, type UserCache} from "./user-cache";

// 1人分の提出を AtCoder Problems から読み、ブラウザに保存して、サイトのツールで共用する処理。

/** 提出の反映の遅れとジャッジのやり直しに備えて、次の取得で読み直す期間（秒）。 */
const RECHECK = 3 * 24 * 60 * 60;

export type HistorySubmission = Omit<ProblemsSubmission, "id" | "user_id">;

/** 1人分のすべての提出。時刻は UNIX 時間（秒）。until は、最後まで読んだ時刻。途中で止まっていれば、読めた最後の提出の時刻。 */
export type SubmissionHistory = CachedUser & {
	/** 次は、この時刻以後の提出を読む。 */
	readonly readUntil: number;
	/** 古い順。 */
	readonly submissions: readonly HistorySubmission[];
};

type PackedHistory = readonly [readUntil: number, submissions: string];

/** 1件を「前の提出からの秒数 問題 結果」にする。コンテストは、問題の ID から分からないときだけ書く。 */
function packHistory({readUntil, submissions}: SubmissionHistory): PackedHistory {
	let previous = 0;
	const lines = submissions.map(({epoch_second: time, problem_id: problem, contest_id: contest, result}) => {
		const gap = (time - previous).toString(36);
		previous = time;
		return [gap, problem, result, ...problem.startsWith(`${contest}_`) ? [] : [contest]].join(" ");
	});
	return [readUntil, lines.join(",")];
}

function unpackHistory(head: CachedUser, [readUntil, lines]: PackedHistory): SubmissionHistory {
	let time = 0;
	const submissions = lines === "" ? [] : lines.split(",").map(line => {
		const [gap, problem, result, contest] = line.split(" ") as [string, string, string, string?];
		time += parseInt(gap, 36);
		return {epoch_second: time, problem_id: problem, contest_id: contest ?? problem.slice(0, problem.lastIndexOf("_")), result};
	});
	return {...head, readUntil, submissions};
}

/** 提出の保存先。どのツールで読んでも、同じ場所に保存する。 */
export function createHistoryCache(storage: Storage): UserCache<SubmissionHistory> {
	return createUserCache(storage, {name: "atcoder-submissions", format: 1, pack: packHistory, unpack: unpackHistory});
}

/** どの時刻の提出まで読んだかと、読み始めから今までの期間のうちの割合（0〜1）。 */
export type HistoryReading = {readonly until: number; readonly ratio: number};

export type ReadHistoryOptions = {
	readonly reader: Pick<ProblemsReader, "submissions">;
	readonly cache: UserCache<SubmissionHistory>;
	readonly signal: AbortSignal;
	/** 1回で読み終わらないとき、1回読むたびに、そこまでの提出を渡す。 */
	readonly onProgress: (history: SubmissionHistory, reading: HistoryReading) => void;
};

/**
 * AtCoder Problems は、大文字と小文字が違う ID でも同じ人の提出を返すので、表記が合っているかを確かめる。
 * 大文字と小文字だけを変えた人の古い提出には、前の表記が残っていることがあるので、1件でも合えばよい。
 */
function assertUserCase(user: string, submissions: readonly ProblemsSubmission[]): void {
	const last = submissions.at(-1);
	if (!last || submissions.some(({user_id: id}) => id === user)) return;
	throw new AppError("input", `The user ID is ${last.user_id}, not ${user}`, {code: WRONG_USER_CASE, hint: `正しい ID は ${last.user_id} です。`});
}

/** 保存してある提出の続きだけを読む。途中で止まっても、次は続きから読める。 */
export async function readHistory(user: string, {reader, cache, signal, onProgress}: ReadHistoryOptions): Promise<SubmissionHistory> {
	const now = Math.floor(Date.now() / 1000);
	const saved = cache.get(user);
	const save = (history: SubmissionHistory): SubmissionHistory => {
		// 打ち間違えた ID を、入力の候補に残さない
		if (history.submissions.length > 0) cache.set(history);
		return history;
	};
	let submissions = saved?.submissions ?? [];
	let from = saved?.readUntil ?? 0;
	/** 割合の始まり。初めて読むときは、最初の提出の時刻にする。 */
	let origin = saved?.readUntil ?? null;
	for (;;) {
		const page = await reader.submissions(user, from, signal);
		// やめた後に届いた結果は使わない
		signal.throwIfAborted();
		assertUserCase(user, page.submissions);
		const read = [...page.submissions].sort((a, b) => a.epoch_second - b.epoch_second || a.id - b.id).map(({id: _, user_id: _user, ...submission}) => submission);
		// 読み直した期間は、新しい結果に入れ替える
		const known = [...submissions.filter(({epoch_second: time}) => time < from), ...read];
		if (page.isLast) return save({user, until: now, readUntil: now - RECHECK, submissions: known});
		const last = read.at(-1)!.epoch_second;
		origin ??= read[0]!.epoch_second;
		// まだ読み直していない期間は、前の結果を残しておく
		submissions = [...known, ...submissions.filter(({epoch_second: time}) => time > last)];
		// 同じ時刻の提出が途中で切れていることがあるので、最後の時刻から読み直す
		from = Math.max(from + 1, last);
		onProgress(save({user, until: Math.max(saved?.until ?? 0, last), readUntil: Math.min(from, now - RECHECK), submissions}), {until: last, ratio: Math.min(1, (from - origin) / (now - origin))});
	}
}
