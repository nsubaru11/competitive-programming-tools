// 提出の番号がすぐには分からないサイトで、提出ボタンを押した時刻から提出の記録を探す。
// 判定が速くて、次に開いたページで判定が終わっていても、拾える。

import {type KeyValueStore, readStored} from "@application/ports/key-value-store";
import type {PendingSubmission} from "@application/submission/pending-submissions";
import type {CheckOutcome, SubmissionResult} from "@application/submission/result-source";
import {isArrayOf, isNumber} from "@domain/validation/guards";
import {onSubmitClick} from "./submit-click";

const PREFIX = "after:";
/** 押した直後の2回目のクリックは、同じ提出として扱う。 */
const SAME_SUBMIT_MS = 5000;
/** この端末とサーバーの時計のずれの許容。 */
const CLOCK_SKEW_MS = 10_000;
/** 提出の記録が現れないまま、この時間が過ぎたら待つのをやめる(提出できなかった場合)。 */
const GIVE_UP_MS = 3 * 60 * 1000;
/** 通知した記録の番号を覚える件数。サイトから読む最近の記録の件数より多ければ足りる。 */
const REMEMBERED_COUNT = 20;

export type SubmissionRecord = {readonly id: number; readonly submittedAt: number};

/** isSubmit に当たるクリックがあったら、押した時刻と問題名を、判定を待つ提出として found に渡す。監視をやめる関数を返す。 */
export function watchSubmits(
	isSubmit: (clicked: Element) => boolean,
	found: (submissions: readonly PendingSubmission[]) => void,
	taskName: () => string = () => "",
): () => void {
	let lastClick = 0;
	return onSubmitClick(isSubmit, () => {
		const now = Date.now();
		if (now - lastClick < SAME_SUBMIT_MS) return;
		lastClick = now;
		found([{id: `${PREFIX}${now}`, contestId: "", taskName: taskName(), addedAt: now}]);
	});
}

/** 判定を待つ提出と、サイトの記録を対応させる。通知した記録の番号を覚えて、同じ記録を二度使わない。 */
export class SubmissionMatcher {
	private readonly state: KeyValueStore;
	private readonly notifiedKey: string;

	constructor(state: KeyValueStore, site: string) {
		this.state = state;
		this.notifiedKey = `result-notifier:${site}:notified`;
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

	/**
	 * 待っている提出を、押した順に、まだ通知していない、押した後の記録に古い順で対応させる。
	 * 後の提出の判定が先に出ることがあるので、番号の大小では通知済みかを判断しない。
	 */
	private match<T extends SubmissionRecord>(submissions: readonly PendingSubmission[], records: readonly T[]): {matched: Map<string, T>; dropped: string[]} {
		const oldestFirst = records.toSorted((a, b) => a.id - b.id);
		const matched = new Map<string, T>();
		const used = new Set(this.notified());
		const dropped: string[] = [];
		for (const {id, addedAt} of submissions.toSorted((a, b) => a.addedAt - b.addedAt)) {
			const record = oldestFirst.find((candidate) => !used.has(candidate.id) && candidate.submittedAt >= addedAt - CLOCK_SKEW_MS);
			if (!record) {
				if (Date.now() - addedAt > GIVE_UP_MS) dropped.push(id);
				continue;
			}
			used.add(record.id);
			matched.set(id, record);
		}
		return {matched, dropped};
	}

	private notified(): readonly number[] {
		return readStored(this.state, this.notifiedKey, isArrayOf(isNumber), []);
	}

	/** 判定を通知する記録を覚える。 */
	private remember(records: readonly SubmissionRecord[]): void {
		if (!records.length) return;
		this.state.set(this.notifiedKey, [...this.notified(), ...records.map(({id}) => id)].slice(-REMEMBERED_COUNT));
	}
}
