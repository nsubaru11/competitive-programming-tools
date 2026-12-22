import type {Contest, Kind} from "../domain/contest";
import type {Measure} from "../domain/series";

/** 日本時間と UTC の差（秒）。 */
const JST = 9 * 60 * 60;

export const MEASURE_NAMES: Readonly<Record<Measure, string>> = {lap: "ラップタイム", elapsed: "AC時刻"};

export function contestName({id}: Contest): string {
	return id.toUpperCase();
}

export function contestUrl({id}: Contest): string {
	return `https://atcoder.jp/contests/${id}`;
}

/** 日本時間の日付（2026-12-22）。 */
export function dateOf(seconds: number): string {
	return new Date((seconds + JST) * 1000).toISOString().slice(0, 10);
}

/** 日本時間の年月（2026年12月）。 */
export function monthOf(seconds: number): string {
	const [year, month] = dateOf(seconds).split("-");
	return `${year}年${Number(month)}月`;
}

/** グラフの横軸に書く、日本時間の年月（2026/12）。 */
export function monthLabel(seconds: number): string {
	return dateOf(seconds).slice(0, 7).replace("-", "/");
}

/** 記号の表示名。ABC の8問目は、時期によって H と Ex の2通りの名前がある。 */
export function letterName(kind: Kind, letter: string): string {
	return kind === "ABC" && letter === "H" ? "H/Ex" : letter;
}
