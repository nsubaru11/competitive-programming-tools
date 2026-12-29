import {isNumber, isRecordOf} from "@domain/validation/guards";
import {type KeyValueStore, readStored} from "@application/ports/key-value-store";

const SEEN_KEY = "clar-notifier:seen";
const isSeenCounts = isRecordOf(isNumber);

/** 通知済みの Clar の件数をタブ間で共有する。 */
export class ClarificationCounter {
	private readonly state: KeyValueStore;

	constructor(state: KeyValueStore) {
		this.state = state;
	}

	/** 今回の件数を記録し、前回より増えた件数を返す。 */
	update(contestId: string, count: number): number {
		const seen = readStored(this.state, SEEN_KEY, isSeenCounts, {});
		const previous = seen[contestId] ?? 0;
		if (count !== previous) this.state.set(SEEN_KEY, {...seen, [contestId]: count});
		return Math.max(count - previous, 0);
	}
}
