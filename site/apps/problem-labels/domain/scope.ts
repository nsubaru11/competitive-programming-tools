import type {Series} from "./contest";
import {compareLetters, letterGroup} from "./problem";
import type {Entry} from "./search";

export type RoundRange = {readonly first: number; readonly last: number};

/** 選べる条件のうち、対応範囲で変わるもの。 */
export type Scope = {
	readonly series: readonly Series[];
	/** 問題の記号。id は letterGroup の値で、name は「H/Ex」のように、同じ記号として扱うものを並べる。 */
	readonly letters: readonly {readonly id: string; readonly name: string}[];
	/** 種類ごとの、最初と最後の回の番号。1回だけのコンテストは入れない。 */
	readonly rounds: ReadonlyMap<string, RoundRange>;
	/** 似た問題を探せる、ラベルの付いた問題。 */
	readonly labeled: ReadonlyMap<string, Entry>;
};

export function scopeOf(entries: readonly Entry[], series: readonly Series[]): Scope {
	// 1回だけのコンテストには回の範囲が無く、記号も難しさの目安にならないので、数えない
	const rounds = entries.flatMap(({places}) => places).filter(({contest: {round}}) => round !== null);
	const letters = [...new Set(rounds.map(({letter}) => letter))].toSorted(compareLetters);
	return {
		series,
		letters: [...Map.groupBy(letters, letterGroup)].map(([id, names]) => ({id, name: names.join("/")})),
		rounds: new Map([...Map.groupBy(rounds, ({contest}) => contest.series.id)].map(([id, places]) => {
			const numbers = places.map(({contest}) => contest.round!);
			return [id, {first: numbers.reduce((a, b) => Math.min(a, b)), last: numbers.reduce((a, b) => Math.max(a, b))}];
		})),
		labeled: new Map(entries.filter(({solutions}) => solutions.length > 0).map(entry => [entry.problem.id, entry])),
	};
}

/** 選んだ種類の、回の番号の範囲。選んでいないか、番号の無い種類だけなら、すべての種類から求める。 */
export function roundRangeOf({rounds}: Scope, contests: readonly string[]): RoundRange {
	const chosen = contests.flatMap(id => rounds.get(id) ?? []);
	const ranges = chosen.length === 0 ? [...rounds.values()] : chosen;
	return {first: Math.min(...ranges.map(({first}) => first)), last: Math.max(...ranges.map(({last}) => last))};
}
