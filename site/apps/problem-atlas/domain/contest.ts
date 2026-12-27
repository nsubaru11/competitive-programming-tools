import type {SiteId} from "./site";

/** 対応しているコンテストの種類。 */
export type Series = {
	/** コンテストの ID から、回の番号を除いたもの（abc）。1回だけのコンテストでは、ID の全体（dp）。 */
	readonly id: string;
	/** 画面に出す名前（ABC）。 */
	readonly name: string;
	/** 回の番号の前に付ける短い名前（ICPC）。無ければ name を使う。 */
	readonly short?: string;
	/** 問題を載せているサイト。無ければ AtCoder。 */
	readonly site?: SiteId;
};

export type Contest = {
	readonly series: Series;
	/** 回の番号。ICPC では開催の年。1回だけのコンテストでは null。 */
	readonly round: number | null;
	/** 画面に出す名前（ABC300）。 */
	readonly name: string;
};

/** コンテストの ID を、種類と回の番号に分ける。対応範囲に無ければ undefined。 */
export function contestOf(id: string, series: readonly Series[]): Contest | undefined {
	const digits = /\d*$/.exec(id)![0];
	const found = series.find(other => id === other.id || id === other.id + digits);
	if (!found) return undefined;
	return id === found.id ? {series: found, round: null, name: found.name} : {series: found, round: Number(digits), name: (found.short ?? found.name) + digits};
}
