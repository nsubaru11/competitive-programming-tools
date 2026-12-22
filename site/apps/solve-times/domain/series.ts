import {formatElapsed, lapTimes} from "@cp-tools/shared";
import {contestKind, type Contest, type Kind} from "./contest";
import type {ContestRecord} from "./record";

/** 時間の測り方。lap は直前の AC から、elapsed はコンテストの開始から。 */
export type Measure = "lap" | "elapsed";

export type Filter = {
	readonly kind: Kind;
	/** Rated の回だけにするか。レートが付かない AWC では使わない。 */
	readonly ratedOnly: boolean;
	/** 直近の何回に絞るか。null はすべて。 */
	readonly recent: number | null;
};

/** 折れ線の点。1つの問題の、1回分の時間。 */
export type Point = {
	/** 絞り込んだ後のコンテストの順番（0 から）。 */
	readonly order: number;
	readonly contest: Contest;
	readonly lap: number;
	readonly elapsed: number;
	readonly wrong: number;
};

/** 条件に合う回を、古い順に選ぶ。1問も解いていない回は、回数に数えない。 */
export function selectRecords(records: readonly ContestRecord[], {kind, ratedOnly, recent}: Filter): readonly ContestRecord[] {
	const matched = records
		.filter(({id, rated, solves}) => contestKind(id) === kind && solves.length > 0 && (rated || !ratedOnly || kind === "AWC"))
		.toSorted((a, b) => a.start - b.start);
	return recent === null ? matched : matched.slice(-recent);
}

/** 問題の記号ごとの点の並び。記号の順に並べる。 */
export function seriesOf(records: readonly ContestRecord[]): ReadonlyMap<string, readonly Point[]> {
	const points = records.flatMap(({solves, ...contest}, order) => {
		const laps = lapTimes(solves.map(solve => solve.elapsed));
		return solves.map(({letter, elapsed, wrong}, i) => ({letter, point: {order, contest, lap: laps[i]!, elapsed, wrong}}));
	});
	const letters = [...new Set(points.map(({letter}) => letter))].toSorted();
	return new Map(letters.map(letter => [letter, points.filter(item => item.letter === letter).map(({point}) => point)]));
}

export type Summary = {readonly best: Point; readonly average: number; readonly count: number};

/** 最速の回と平均。同じ時間なら、新しいほうを最速にする。points は空にしない。 */
export function summarize(points: readonly Point[], measure: Measure): Summary {
	const best = points.reduce((a, b) => b[measure] <= a[measure] ? b : a);
	const total = points.reduce((sum, point) => sum + point[measure], 0);
	return {best, average: Math.round(total / points.length), count: points.length};
}

/** 順位表と同じ `10:53(3)` の形にする。誤答が無ければ括弧を付けない。 */
export function formatTime(seconds: number, wrong = 0): string {
	return formatElapsed(seconds) + (wrong > 0 ? `(${wrong})` : "");
}
