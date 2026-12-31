import type {Conditions, OrderId, StateId} from "./conditions";
import {contestOf, type Contest, type Series} from "./contest";
import {colorOf} from "./difficulty";
import {normalize, type LabelTree} from "./label";
import {letterGroup, placesOf, type Problem} from "./problem";
import {similarTo} from "./similar";
import {wordsOf, type Word} from "./words";

/** 探しやすい形にした問題。 */
export type Entry = {
	readonly problem: Problem;
	/** 開催の順。古いコンテストほど小さい。 */
	readonly order: number;
	/** 問題が出た場所。2つのコンテストに共通の問題では、2つになる。 */
	readonly places: readonly {readonly contest: Contest; readonly letter: string}[];
	/** 回と問題の名前、題名。文字は normalize でそろえてある。 */
	readonly text: string;
	/** 題名だけ。文字は normalize でそろえてある。 */
	readonly title: string;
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

/** 探しやすい形にする。problems は、readProblems が確かめた順に並べておく。 */
export function entriesOf(problems: readonly Problem[], series: readonly Series[], tree: LabelTree): readonly Entry[] {
	const orders = new Map([...new Set(problems.map(({contest}) => contest))].map((contest, i) => [contest, i]));
	return problems.map(problem => {
		const places = placesOf(problem).map(({contest, letter}) => ({contest: contestOf(contest, series)!, letter}));
		const solutions = problem.solutions.map(({labels}) => new Set(labels.flatMap(id => [...tree.lineageOf(id)])));
		return {
			problem,
			order: orders.get(problem.contest)!,
			places,
			text: [...places.map(({contest, letter}) => contest.name + letter), problem.title].map(normalize).join("\n"),
			title: normalize(problem.title),
			solutions,
			labels: new Set(solutions.flatMap(labels => [...labels])),
		};
	});
}

/** 英字1文字は、問題の記号とみなす。 */
function hasWord({places, text}: Entry, {text: word, isPhrase}: Word): boolean {
	return !isPhrase && /^[a-z]$/.test(word) ? places.some(({letter}) => letterGroup(letter).toLowerCase() === word) : text.includes(word);
}

/**
 * 言葉をすべて含むか、入力の全体が題名に含まれる問題を探す。全体でも比べるのは、英字1文字を含む題名（Iroha and a Grid）を、
 * そのまま入れても見つかるようにするため。1文字だけの入力は、記号のままにする。
 */
function textMatcher(input: string): (entry: Entry) => boolean {
	const words = wordsOf(input);
	const whole = normalize(input);
	return entry => words.every(word => hasWord(entry, word)) || (whole.length > 1 && entry.title.includes(whole));
}

/** コンテストの種類、記号、回の範囲は、1つの場所がすべてに当てはまるかを見る。 */
function isPlaceMatched({contest: {series, round}, letter}: Entry["places"][number], {contests, letters, first, last}: Conditions): boolean {
	return (contests.length === 0 || contests.includes(series.id))
		&& (letters.length === 0 || letters.includes(letterGroup(letter)))
		&& (first === null || (round !== null && round >= first))
		&& (last === null || (round !== null && round <= last));
}

function isMatched(entry: Entry, conditions: Conditions, hasText: (entry: Entry) => boolean): boolean {
	const {problem: {difficulty}, places} = entry;
	const {labels, colors} = conditions;
	return labels.every(id => entry.labels.has(id))
		&& (colors.length === 0 || (difficulty !== null && colors.includes(colorOf(difficulty).id)))
		&& places.some(place => isPlaceMatched(place, conditions))
		&& hasText(entry);
}

/** 難易度が分からない問題を、最後に並べる値。 */
const LAST = Number.MAX_SAFE_INTEGER;

/** 小さいほど先に並べる値。値が同じ問題は、新しいコンテストから順に並べる。 */
const RANKS: Readonly<Record<Exclude<OrderId, "near">, (entry: Entry) => number>> = {
	new: ({order}) => -order,
	old: ({order}) => order,
	easy: ({problem: {difficulty}}) => difficulty ?? LAST,
	hard: ({problem: {difficulty}}) => difficulty === null ? LAST : -difficulty,
};

/** 似た問題を探すときの、もとの問題と、似た問題ごとの近さ。 */
type Similar = {readonly target: Entry; readonly nearness: ReadonlyMap<Entry, number>};

/** 直前に求めた結果。全問との比較には時間がかかり、絞り込みや並べ方を変える間は、もとの問題が変わらない。 */
let last: {readonly entries: readonly Entry[]; readonly id: string; readonly similar: Similar | null} | null = null;

function similarOf(entries: readonly Entry[], id: string | null): Similar | null {
	if (id === null) return null;
	if (last?.entries !== entries || last.id !== id) last = {entries, id, similar: compare(entries, id)};
	return last.similar;
}

function compare(entries: readonly Entry[], id: string): Similar | null {
	const target = entries.find(({problem}) => problem.id === id);
	return target ? {target, nearness: similarTo(target, entries, countLabels(entries))} : null;
}

/** 近い順では、近さが同じ問題を、難易度がもとの問題に近い順に並べる。 */
function nearRanks({target, nearness}: Similar): readonly ((entry: Entry) => number)[] {
	const {difficulty: base} = target.problem;
	return [({problem: {difficulty}}) => base === null || difficulty === null ? LAST : Math.abs(difficulty - base), entry => -nearness.get(entry)!];
}

function sortBy(order: OrderId, entries: readonly Entry[], similar: Similar | null): readonly Entry[] {
	const ranks = order !== "near" ? [RANKS[order]] : similar === null ? [] : nearRanks(similar);
	return [RANKS.new, ...ranks].reduce((sorted, rankOf) => sorted.toSorted((a, b) => rankOf(a) - rankOf(b)), entries);
}

/** 条件に合う問題を探す。entries は、entriesOf が返した順のままにする。AC したかどうかは、filterByState で絞り込む。 */
export function search(entries: readonly Entry[], conditions: Conditions): Found {
	const {labels, order} = conditions;
	const hasText = textMatcher(conditions.text);
	const similar = similarOf(entries, conditions.similar);
	const candidates = similar === null ? entries : [...similar.nearness.keys()];
	const found = sortBy(order, candidates.filter(entry => isMatched(entry, conditions, hasText)), similar);
	const {together = [], apart = []} = Object.groupBy(found, ({solutions}) => labels.length === 0 || solutions.some(own => labels.every(id => own.has(id))) ? "together" : "apart");
	return {together, apart};
}

/** AC したかどうかで絞り込む。solved は、AC した問題の ID。 */
export function filterByState({together, apart}: Found, states: readonly StateId[], solved: ReadonlySet<string>): Found {
	const filter = (entries: readonly Entry[]): readonly Entry[] => states.length === 0 ? entries : entries.filter(({problem: {id}}) => states.includes(solved.has(id) ? "solved" : "unsolved"));
	return {together: filter(together), apart: filter(apart)};
}

/** ラベルごとの、そのラベルか下のラベルが付いた問題の数。 */
export function countLabels(entries: readonly Entry[]): ReadonlyMap<string, number> {
	const counts = new Map<string, number>();
	for (const {labels} of entries) for (const id of labels) counts.set(id, (counts.get(id) ?? 0) + 1);
	return counts;
}
