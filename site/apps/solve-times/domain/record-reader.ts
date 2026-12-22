import type {Contest} from "./contest";
import {recordOf, type ContestRecord, type Submission} from "./record";

/**
 * 提出を古い順に受け取り、最後まで読めた回から記録にする。
 * 提出は一度に全部は届かないので、どこまで読めば回の記録が決まるかと、次にどこから読めばよいかを決める。
 */
export class RecordReader {
	readonly #contests: readonly Contest[];
	readonly #submissions = new Map<number, Submission>();
	#finished = 0;
	#position: number;

	/** contests は、これから読む回を古い順に並べたもの。 */
	constructor(contests: readonly Contest[]) {
		this.#contests = contests;
		this.#position = contests[0]?.start ?? 0;
	}

	/** まだ読み終えていない最初の回。すべて読み終えたら null。 */
	get next(): Contest | null {
		return this.#contests[this.#finished] ?? null;
	}

	/** 次は、この時刻以後の提出を読む。 */
	get position(): number {
		return this.#position;
	}

	/** position 以後の提出を足し、記録が決まった回を返す。until は、どの時刻の提出まで足したか。 */
	add(submissions: readonly Submission[], until: number): readonly ContestRecord[] {
		for (const submission of submissions) this.#submissions.set(submission.id, submission);
		const records: ContestRecord[] = [];
		for (let contest = this.next; contest && contest.end <= until; contest = this.next) {
			records.push(recordOf(contest, [...this.#submissions.values()]));
			this.#finished++;
		}
		const {next} = this;
		if (!next) {
			this.#position = until;
			return records;
		}
		// until と同じ時刻の提出が残っていることがあるので、until から読む。足した提出がすべて同じ時刻でも、先へは進める
		this.#position = Math.max(next.start, until, this.#position + 1);
		for (const {id, epoch_second: time} of this.#submissions.values()) if (time < next.start) this.#submissions.delete(id);
		return records;
	}
}
