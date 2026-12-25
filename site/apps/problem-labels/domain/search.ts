import type {Conditions, OrderId} from "./conditions";
import {colorOf} from "./difficulty";
import {normalize, type LabelTree} from "./label";
import {letterGroup, roundOf, type Problem} from "./problem";

/** 探しやすい形にした問題。 */
export type Entry = {
	readonly problem: Problem;
	readonly round: number;
	/** 回と問題の名前、題名。文字は normalize でそろえてある。 */
	readonly text: string;
	/** 解法ごとの、ラベルとその先祖。 */
	readonly solutions: readonly ReadonlySet<string>[];
	/** どれかの解法にあるラベルと、その先祖。 */
	readonly labels: ReadonlySet<string>;
};

export type Found = {
	/** 選んだラベルが、1つの解法にそろう問題。 */
	readonly together: readonly Entry[];
	/** 選んだラベルが、別々の解法に分かれている問題。 */
	readonly apart: readonly Entry[];
};

export function entryOf(problem: Problem, tree: LabelTree): Entry {
	const {contest, letter, title} = problem;
	const solutions = problem.solutions.map(({labels}) => new Set(labels.flatMap(id => [...tree.lineageOf(id)])));
	return {
		problem,
		round: roundOf(problem),
		text: `${contest}${normalize(letter)}\n${normalize(title)}`,
		solutions,
		labels: new Set(solutions.flatMap(labels => [...labels])),
	};
}

/** 英字1文字は、問題の記号とみなす。 */
function hasWord({problem, text}: Entry, word: string): boolean {
	return /^[a-h]$/.test(word) ? letterGroup(problem.letter).toLowerCase() === word : text.includes(word);
}

function isMatched(entry: Entry, {labels, text, colors, letters, first, last}: Conditions): boolean {
	const {problem: {letter, difficulty}, round} = entry;
	return labels.every(id => entry.labels.has(id))
		&& (colors.length === 0 || (difficulty !== null && colors.includes(colorOf(difficulty).id)))
		&& (letters.length === 0 || letters.includes(letterGroup(letter)))
		&& round >= (first ?? 0)
		&& round <= (last ?? Infinity)
		&& text.split(/\s+/).map(normalize).every(word => word === "" || hasWord(entry, word));
}

/** 難易度が分からない問題を、最後に並べる値。 */
const LAST = Number.MAX_SAFE_INTEGER;

/** 小さいほど先に並べる値。値が同じ問題は、新しい回から順に並べる。 */
const RANKS: Readonly<Record<OrderId, (entry: Entry) => number>> = {
	new: ({round}) => -round,
	old: ({round}) => round,
	easy: ({problem: {difficulty}}) => difficulty ?? LAST,
	hard: ({problem: {difficulty}}) => difficulty === null ? LAST : -difficulty,
};

function sortBy(order: OrderId, entries: readonly Entry[]): readonly Entry[] {
	const compare = (rankOf: (entry: Entry) => number) => (a: Entry, b: Entry): number => rankOf(a) - rankOf(b);
	return entries.toSorted(compare(RANKS.new)).toSorted(compare(RANKS[order]));
}

/** 条件に合う問題を探す。entries は、回と記号の順に並べておく。 */
export function search(entries: readonly Entry[], conditions: Conditions): Found {
	const {labels, order} = conditions;
	const found = sortBy(order, entries.filter(entry => isMatched(entry, conditions)));
	const {together = [], apart = []} = Object.groupBy(found, ({solutions}) => labels.length === 0 || solutions.some(own => labels.every(id => own.has(id))) ? "together" : "apart");
	return {together, apart};
}

/** ラベルごとの、そのラベルか下のラベルが付いた問題の数。 */
export function countLabels(entries: readonly Entry[]): ReadonlyMap<string, number> {
	const counts = new Map<string, number>();
	for (const {labels} of entries) for (const id of labels) counts.set(id, (counts.get(id) ?? 0) + 1);
	return counts;
}
