import type {PendingSubmission} from "./pending-submissions";

export type SubmissionResult = {
	/** AC、WA などの短い形。 */
	readonly verdict: string;
	/** 通知の題名にする問題名。省略すると、登録したときの問題名を使う。 */
	readonly title?: string;
	/** 実行時間やメモリなど、題名の下に並べる値。 */
	readonly metrics: readonly string[];
	/** 提出の詳細のページ。 */
	readonly url: string;
};

export type CheckOutcome = {
	/** 判定が出た提出の結果。キーは、判定を待っている提出の ID。 */
	readonly finished: ReadonlyMap<string, SubmissionResult>;
	/** これ以上は待たない提出の ID。 */
	readonly dropped?: readonly string[];
	/** すべて読めたら true。false なら、間隔を空けて確認し直す。 */
	readonly ok: boolean;
	/** サイトが勧める、次の確認までの時間。 */
	readonly nextIntervalMs?: number | undefined;
};

/** サイトごとの、判定を待つ提出の見つけ方と、結果の読み方。 */
export interface ResultSource {
	/** サイトの ID。判定を待つ提出は、サイトごとに分けて記憶する。 */
	readonly site: string;
	/** 確認の間隔の下限。 */
	readonly intervalMs: number;

	/** 判定を待つ提出を見つけたら found に渡す。監視をやめる関数を返す。 */
	watch(found: (submissions: readonly PendingSubmission[]) => void): () => void;

	check(submissions: readonly PendingSubmission[]): Promise<CheckOutcome>;
}
