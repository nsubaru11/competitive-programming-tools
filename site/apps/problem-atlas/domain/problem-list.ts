import {contestOf, type Series} from "./contest";
import {compareLetters, placesOf, type Place, type Problem} from "./problem";

/** AtCoder Problems の一覧のうち、使う部分。ほかのサイトの一覧も、この形にそろえる。 */
export type ProblemList = {
	readonly contests: readonly {readonly id: string; readonly start_epoch_second: number}[];
	readonly pairs: readonly {readonly contest_id: string; readonly problem_id: string; readonly problem_index: string}[];
	readonly names: readonly {readonly id: string; readonly name: string}[];
	readonly models: Readonly<Record<string, {readonly difficulty?: number}>>;
};

/** この値より低い難易度は、負にならないように直す。AtCoder Problems の画面と同じ計算。 */
const LOW = 400;

function difficultyOf(model: ProblemList["models"][string] | undefined): number | null {
	const raw = model?.difficulty;
	return raw === undefined ? null : Math.round(raw >= LOW ? raw : LOW / Math.exp(1 - raw / LOW));
}

/** 対応範囲の問題が出た場所を、開催の古い順に並べる。同時に開いたコンテストは、対応範囲に書いた順にする。 */
function placesIn(series: readonly Series[], {contests, pairs}: ProblemList): readonly (Place & {readonly id: string})[] {
	const starts = new Map(contests.map(({id, start_epoch_second: start}) => [id, start]));
	return pairs.flatMap(({contest_id: contest, problem_id: id, problem_index: letter}) => {
		const found = contestOf(contest, series);
		if (!found) return [];
		const start = starts.get(contest);
		if (start === undefined) throw new Error(`No start time of ${contest}`);
		return [{contest, id, letter, start, rank: series.indexOf(found.series)}];
	}).toSorted((a, b) => a.start - b.start || a.rank - b.rank || a.contest.localeCompare(b.contest, "en") || compareLetters(a.letter, b.letter));
}

/**
 * 問題を対応範囲に合わせる。無い問題はラベルの無い問題として足し、範囲から外れた問題は除く。題名と難易度も直し、付けたラベルは変えない。
 * 2つのコンテストに共通の問題は、先に並ぶほうの問題にまとめる。
 */
export function mergeProblems(problems: readonly Problem[], series: readonly Series[], list: ProblemList): readonly Problem[] {
	const titles = new Map(list.names.map(({id, name}) => [id, name]));
	const known = new Map(problems.map(problem => [problem.id, problem]));
	const merged = new Map<string, Problem>();
	for (const {id, contest, letter} of placesIn(series, list)) {
		const first = merged.get(id);
		const title = titles.get(id);
		if (title === undefined) throw new Error(`No title of ${id}`);
		if (first) merged.set(id, {...first, also: [...first.also ?? [], {contest, letter}]});
		else merged.set(id, {contest, id, letter, title, difficulty: difficultyOf(list.models[id]), solutions: known.get(id)?.solutions ?? []});
	}
	for (const problem of problems) {
		const found = merged.get(problem.id);
		const places = found ? placesOf(found) : [];
		const lost = placesOf(problem).find(({contest, letter}) => contestOf(contest, series) && !places.some(place => place.contest === contest && place.letter === letter));
		if (lost) throw new Error(`${problem.id} is not in the problem list as ${lost.contest} ${lost.letter}`);
	}
	return [...merged.values()];
}
