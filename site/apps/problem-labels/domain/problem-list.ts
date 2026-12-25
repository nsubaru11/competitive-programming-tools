import {compareProblems, LETTERS, type Problem} from "./problem";

/** AtCoder Problems の一覧のうち、使う部分。 */
export type ProblemList = {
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

/** 題名と難易度を一覧に合わせ、無い問題をラベルの無い問題として足す。付けたラベルは変えない。 */
export function mergeProblems(problems: readonly Problem[], {pairs, names, models}: ProblemList): readonly Problem[] {
	const titles = new Map(names.map(({id, name}) => [id, name]));
	const known = new Map(problems.map(problem => [`${problem.contest} ${problem.id}`, problem]));
	for (const {contest_id: contest, problem_id: id, problem_index: letter} of pairs) {
		if (!/^abc\d+$/.test(contest)) continue;
		if (!LETTERS.includes(letter)) throw new Error(`Unknown letter of ${id}: ${letter}`);
		const title = titles.get(id);
		if (title === undefined) throw new Error(`No title of ${id}`);
		const key = `${contest} ${id}`;
		known.set(key, {contest, id, letter, title, difficulty: difficultyOf(models[id]), solutions: known.get(key)?.solutions ?? []});
	}
	return [...known.values()].toSorted(compareProblems);
}
