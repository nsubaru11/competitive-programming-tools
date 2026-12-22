import type {Participant, RawStandings, Task} from "../src/standings";

export const MINUTE_MS = 60 * 1000;

export const TASKS: readonly Task[] = ["A", "B", "C"].map(label => ({
	id: `abc350_${label.toLowerCase()}`,
	label,
	name: `Problem ${label}`,
}));

/** minutes は、A から順に、AC までの分。null は未正解。 */
export function participant(name: string, minutes: readonly (number | null)[], submitted = true): Participant {
	const solved = minutes.flatMap((minute, index) => {
		const task = TASKS[index];
		return minute === null || !task ? [] : [[task.id, {elapsedMs: minute * MINUTE_MS, penalty: 0}] as const];
	});
	return {name, submitted, solved: Object.fromEntries(solved)};
}

type RowOptions = {
	/** コンテスト前のレート。 */
	readonly rating?: number;
	/** いまのレート。 */
	readonly currentRating?: number;
	/** レートの変動の対象か。 */
	readonly rated?: boolean;
	readonly team?: boolean;
	readonly penalty?: number;
	/** バーチャル参加中の経過時間（ナノ秒）。 */
	readonly virtualElapsed?: number;
};

/** サイトの順位表の1行。minutes は participant と同じ。 */
export function rawRow(name: string, minutes: readonly (number | null)[], options: RowOptions = {}): RawStandings["StandingsData"][number] {
	const {rating = 1200, currentRating = rating, rated = true, team = false, penalty = 0, virtualElapsed = -1} = options;
	return {
		UserScreenName: name,
		Rating: currentRating,
		OldRating: rating,
		IsRated: rated,
		IsTeam: team,
		Additional: {"standings.virtualElapsed": virtualElapsed},
		TaskResults: Object.fromEntries(minutes.map((minute, index) => [TASKS[index]?.id, {
			Status: minute === null ? 10 : 1,
			Elapsed: (minute ?? 0) * MINUTE_MS * 1_000_000,
			Penalty: minute === null ? 0 : penalty,
		}])),
	};
}

/** fixed は、レートが確定したか。 */
export function rawStandings(rows: RawStandings["StandingsData"], fixed = true): RawStandings {
	return {
		Fixed: fixed,
		TaskInfo: TASKS.map(({id, label, name}) => ({Assignment: label, TaskName: name, TaskScreenName: id})),
		StandingsData: rows,
	};
}
