import type {Series} from "./contest";
import {compareLetters, letterGroup} from "./problem";
import type {Entry} from "./search";

/** 選べる条件のうち、対応範囲で変わるもの。 */
export type Scope = {
	readonly series: readonly Series[];
	/** 問題の記号。id は letterGroup の値で、name は「H/Ex」のように、同じ記号として扱うものを並べる。 */
	readonly letters: readonly {readonly id: string; readonly name: string}[];
	/** いちばん新しい回の番号。 */
	readonly lastRound: number;
};

export function scopeOf(entries: readonly Entry[], series: readonly Series[]): Scope {
	// 1回だけのコンテストには回の範囲が無く、記号も難しさの目安にならないので、数えない
	const rounds = entries.flatMap(({places}) => places).filter(({contest: {round}}) => round !== null);
	const letters = [...new Set(rounds.map(({letter}) => letter))].toSorted(compareLetters);
	return {
		series,
		letters: [...Map.groupBy(letters, letterGroup)].map(([id, names]) => ({id, name: names.join("/")})),
		lastRound: Math.max(...rounds.map(({contest: {round}}) => round!)),
	};
}
