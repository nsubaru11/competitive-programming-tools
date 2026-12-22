import {problemLetter, type Contest} from "./contest";

/** AtCoder Problems の提出のうち、計算に使う項目。 */
export type Submission = {
	readonly id: number;
	readonly epoch_second: number;
	readonly problem_id: string;
	readonly contest_id: string;
	readonly result: string;
};

/** 解いた問題1つ分。 */
export type Solve = {
	readonly letter: string;
	/** コンテストの開始から AC までの秒数。 */
	readonly elapsed: number;
	/** AC までの誤答の数。 */
	readonly wrong: number;
};

/** コンテスト1回分の記録。solves は解いた順に並べる。 */
export type ContestRecord = Contest & {readonly solves: readonly Solve[]};

/** 1人分の記録。時刻は UNIX 時間（秒）。 */
export type UserRecords = {
	readonly user: string;
	/** 最後に取得した時刻。 */
	readonly fetchedAt: number;
	/** この時刻までに終わった回は、読み直さなくてよい。 */
	readonly readUntil: number;
	/** 古い順。 */
	readonly records: readonly ContestRecord[];
};

/** 1問でも解いた記録があるか。 */
export function hasSolves({records}: UserRecords): boolean {
	return records.some(({solves}) => solves.length > 0);
}

/** 順位表の誤答の数に入らない結果。 */
const NOT_COUNTED: ReadonlySet<string> = new Set(["CE", "IE", "WJ", "WR"]);

/** コンテスト中の提出から、解いた問題を求める。解けなかった問題は含めない。 */
export function recordOf(contest: Contest, submissions: readonly Submission[]): ContestRecord {
	const inContest = submissions
		.filter(({contest_id: id, epoch_second: time}) => id === contest.id && time >= contest.start && time < contest.end)
		.toSorted((a, b) => a.epoch_second - b.epoch_second || a.id - b.id);
	const wrong = new Map<string, number>();
	const solves = new Map<string, Solve>();
	for (const {problem_id: problem, epoch_second: time, result} of inContest) {
		if (solves.has(problem) || NOT_COUNTED.has(result)) continue;
		const count = wrong.get(problem) ?? 0;
		if (result === "AC") solves.set(problem, {letter: problemLetter(problem), elapsed: time - contest.start, wrong: count});
		else wrong.set(problem, count + 1);
	}
	return {...contest, solves: [...solves.values()]};
}
