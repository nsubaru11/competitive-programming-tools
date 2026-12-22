/** 目盛りの間隔の候補（秒）。 */
const STEPS = [10, 20, 30, 60, 120, 300, 600, 900, 1200, 1800, 3600];

/** 目盛りの間隔の数の上限。 */
const MAX_INTERVALS = 4;

/** AC した回がこれより少ないと、普段の長さが決まらない。 */
const MIN_COUNT = 10;

export type Scale = {
	readonly max: number;
	readonly ticks: readonly {readonly value: number; readonly label: string}[];
};

/** 縦軸に収める長さ。10回に9回が収まる長さの2倍までを普段の範囲とみなし、それを大きく超える値は範囲の外に出す。 */
function limitOf(values: readonly number[]): number {
	const sorted = values.toSorted((a, b) => a - b);
	const longest = sorted.at(-1) ?? 0;
	if (sorted.length < MIN_COUNT) return longest;
	const usual = sorted[Math.floor((sorted.length - 1) * 0.9)]! * 2;
	return longest > usual * 1.25 ? usual : longest;
}

/** 目盛りの文字。1分に満たない間隔のときだけ、秒まで書く。 */
function labelOf(seconds: number, step: number): string {
	return step < 60 ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}` : `${seconds / 60}分`;
}

/**
 * 縦軸の範囲と目盛りを決める。遅刻などで飛び抜けて長い値があるときは、
 * ほかの回の変化がつぶれないように、その値を範囲の外に出す（グラフでは上端に▲で示す）。
 */
export function timeScale(values: readonly number[]): Scale {
	const limit = Math.max(limitOf(values), STEPS[0]!);
	const step = STEPS.find(candidate => limit / candidate <= MAX_INTERVALS) ?? STEPS.at(-1)!;
	const intervals = Math.ceil(limit / step);
	return {
		max: intervals * step,
		ticks: Array.from({length: intervals + 1}, (_, i) => ({value: i * step, label: labelOf(i * step, step)})),
	};
}
