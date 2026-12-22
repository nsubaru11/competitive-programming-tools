export const KINDS = ["ABC", "ARC", "AGC", "AWC"] as const;
export type Kind = typeof KINDS[number];

/** コンテスト1回分。時刻は UNIX 時間（秒）。 */
export type Contest = {
	readonly id: string;
	readonly start: number;
	readonly end: number;
	readonly rated: boolean;
};

/** コンテストの種類。ADT や AHC など、対象でないコンテストは null。 */
export function contestKind(id: string): Kind | null {
	const name = /^([a-z]+)\d+$/.exec(id)?.[1]?.toUpperCase();
	return KINDS.find(kind => kind === name) ?? null;
}

/** ABC と ARC が問題を共有していた回。この間の ARC の問題は、どちらのコンテストでも C から始まる。 */
const SHARED_ARC = {first: 58, last: 103};

/**
 * 問題の ID から、コンテストでの記号を求める。
 * 記号の一覧を取得しなくて済むように、ID の決まりから計算する。ABC、ARC、AGC、AWC のすべての問題で一覧と一致した（2026-12-22）。
 */
export function problemLetter(problemId: string): string {
	const separator = problemId.lastIndexOf("_");
	const tail = problemId.slice(separator + 1);
	// 初期のコンテストでは、記号の代わりに番号が付いている（abc001_1）
	const letter = /^\d$/.test(tail) ? shift("A", Number(tail) - 1) : tail.toUpperCase();
	const arc = Number(/^arc(\d+)$/.exec(problemId.slice(0, separator))?.[1]);
	return arc >= SHARED_ARC.first && arc <= SHARED_ARC.last ? shift(letter, 2) : letter;
}

function shift(letter: string, count: number): string {
	return String.fromCharCode(letter.charCodeAt(0) + count) + letter.slice(1);
}
