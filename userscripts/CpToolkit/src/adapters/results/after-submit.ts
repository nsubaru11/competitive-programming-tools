// 提出の番号がすぐには分からないサイトで、提出ボタンを押した時刻から提出の記録を探す。
// 判定が速くて、次に開いたページで判定が終わっていても、拾える。

import {type KeyValueStore, readStored} from "@application/ports/key-value-store";
import type {PendingSubmission} from "@application/submission/pending-submissions";
import type {CheckOutcome, SubmissionResult} from "@application/submission/result-source";
import {isNumber} from "@domain/validation/guards";
import {onSubmitClick} from "./submit-click";

const PREFIX = "after:";
/** 押した直後の2回目のクリックは、同じ提出として扱う。 */
const SAME_SUBMIT_MS = 5000;
/** この端末とサーバーの時計のずれの許容。 */
const CLOCK_SKEW_MS = 10_000;
/** 提出の記録が現れないまま、この時間が過ぎたら待つのをやめる(提出できなかった場合)。 */
const GIVE_UP_MS = 3 * 60 * 1000;

export type SubmissionRecord = {readonly id: number; readonly submittedAt: number};

/** isSubmit に当たるクリックがあったら、押した時刻を、判定を待つ提出として found に渡す。監視をやめる関数を返す。 */
export function watchSubmits(isSubmit: (clicked: Element) => boolean, found: (submissions: readonly PendingSubmission[]) => void): () => void {
	let lastClick = 0;
	return onSubmitClick(isSubmit, () => {
		const now = Date.now();
		if (now - lastClick < SAME_SUBMIT_MS) return;
		lastClick = now;
		found([{id: `${PREFIX}${now}`, contestId: "", taskName: "", addedAt: now}]);
	});
}

/** 判定を待つ提出と、サイトの記録を対応させる。通知した記録の番号を覚えて、同じ記録を二度使わない。 */
export class SubmissionMatcher {
	private readonly state: KeyValueStore;
	private readonly lastKey: string;

	constructor(state: KeyValueStore, site: string) {
		this.state = state;
		this.lastKey = `result-notifier:${site}:last`;
	}

	/** 待っている提出を記録と対応させ、判定が出たものを結果にする。resultOf は、判定中なら null を返す。 */
	settle<T extends SubmissionRecord>(submissions: readonly PendingSubmission[], records: readonly T[], resultOf: (record: T) => SubmissionResult | null): CheckOutcome {
		const {matched, dropped} = this.match(submissions, records);
		const finished = new Map<string, SubmissionResult>();
		const judged: T[] = [];
		for (const [id, record] of matched) {
			const result = resultOf(record);
			if (!result) continue;
			finished.set(id, result);
			judged.push(record);
		}
		this.remember(judged);
		return {finished, dropped, ok: true};
	}

	/** 番号で待つ提出はその記録に、時刻で待つ提出は、通知した記録より新しい、押した後の記録に古い順で対応させる。 */
	private match<T extends SubmissionRecord>(submissions: readonly PendingSubmission[], records: readonly T[]): {matched: Map<string, T>; dropped: string[]} {
		const oldestFirst = records.toSorted((a, b) => a.id - b.id);
		const matched = new Map<string, T>();
		const numbered = new Set<string>();
		for (const {id} of submissions) {
			if (id.startsWith(PREFIX)) continue;
			numbered.add(id);
			const record = oldestFirst.find((candidate) => String(candidate.id) === id);
			if (record) matched.set(id, record);
		}

		const last = readStored(this.state, this.lastKey, isNumber, 0);
		const claimed = new Set<number>();
		const dropped: string[] = [];
		const timed = submissions.filter(({id}) => id.startsWith(PREFIX)).toSorted((a, b) => a.addedAt - b.addedAt);
		for (const {id, addedAt} of timed) {
			const record = oldestFirst.find((candidate) => {
				return candidate.id > last && !claimed.has(candidate.id) && candidate.submittedAt >= addedAt - CLOCK_SKEW_MS;
			});
			if (!record) {
				if (Date.now() - addedAt > GIVE_UP_MS) dropped.push(id);
				continue;
			}
			claimed.add(record.id);
			// 同じ提出を番号でも待っていれば、番号のほうに任せる
			if (numbered.has(String(record.id))) dropped.push(id);
			else matched.set(id, record);
		}
		return {matched, dropped};
	}

	/** 判定を通知する記録を覚える。 */
	private remember(records: readonly SubmissionRecord[]): void {
		const last = readStored(this.state, this.lastKey, isNumber, 0);
		const newest = Math.max(last, ...records.map(({id}) => id));
		if (newest > last) this.state.set(this.lastKey, newest);
	}
}
