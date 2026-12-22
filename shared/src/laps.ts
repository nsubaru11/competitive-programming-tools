/** 秒数を、順位表と同じ `m:ss` の形にする。 */
export function formatElapsed(seconds: number): string {
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/**
 * 解いた時刻ごとに、直前に解いた時刻（最初は開始）からの秒数を返す。
 * 引数は問題の順で、解いた順でなくてよい。解いていない問題は null のまま返す。
 */
export function lapTimes(solvedAt: readonly (number | null)[]): readonly (number | null)[] {
	const order = solvedAt
		.flatMap((time, index) => (time === null ? [] : [{time, index}]))
		.sort((a, b) => a.time - b.time);
	const laps: (number | null)[] = solvedAt.map(() => null);
	let previous = 0;
	for (const {time, index} of order) {
		laps[index] = time - previous;
		previous = time;
	}
	return laps;
}
