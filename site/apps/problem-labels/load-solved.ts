import type {ProblemsReader} from "@cp-tools/shared";

/** 提出の反映の遅れに備えて、次の取得で読み直す期間（秒）。 */
const RECHECK = 3 * 24 * 60 * 60;

/** AtCoder の1人分の、AC した問題。時刻は UNIX 時間（秒）。 */
export type SolvedRecord = {
	readonly user: string;
	/** 最後まで読み終えた時刻。途中で止まっていれば 0。 */
	readonly fetchedAt: number;
	/** この時刻より前の提出は、読み直さなくてよい。 */
	readonly readUntil: number;
	/** AC した問題の ID。対応範囲の外の問題も入れておき、範囲が広がっても読み直さずに済むようにする。 */
	readonly ids: readonly string[];
};

export type LoadSolvedOptions = {
	readonly reader: Pick<ProblemsReader, "submissions">;
	/** 同じ人の、前に保存した記録。無ければ null。 */
	readonly saved: SolvedRecord | null;
	readonly signal: AbortSignal;
	/** 1回読むたびに、途中までの記録と、読み終えた期間の割合（0〜1）を渡す。 */
	readonly onProgress: (record: SolvedRecord, ratio: number) => void;
};

/** 保存した記録に、新しい提出の AC だけを足す。 */
export async function loadSolved(user: string, {reader, saved, signal, onProgress}: LoadSolvedOptions): Promise<SolvedRecord> {
	const now = Math.floor(Date.now() / 1000);
	const ids = new Set(saved?.ids);
	let from = saved?.readUntil ?? 0;
	/** 割合の始まり。初めて読むときは、最初の提出の時刻にする。 */
	let origin = saved?.readUntil ?? null;
	for (;;) {
		const {submissions, isLast} = await reader.submissions(user, from, signal);
		// やめた後に届いた結果で、新しい記録を上書きしない
		signal.throwIfAborted();
		for (const {problem_id: id, result} of submissions) if (result === "AC") ids.add(id);
		if (isLast) return {user, fetchedAt: now, readUntil: now - RECHECK, ids: [...ids]};
		origin ??= submissions[0]!.epoch_second;
		// 同じ時刻の提出が途中で切れていることがあるので、最後の時刻から読み直す
		from = Math.max(from + 1, submissions.at(-1)!.epoch_second);
		onProgress({user, fetchedAt: 0, readUntil: Math.min(from, now - RECHECK), ids: [...ids]}, Math.min(1, (from - origin) / (now - origin)));
	}
}
