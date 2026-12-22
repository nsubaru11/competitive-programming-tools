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

type RowOptions = {readonly rating?: number; readonly competitions?: number; readonly team?: boolean; readonly penalty?: number};

/** サイトの順位表の1行。minutes は participant と同じ。 */
export function rawRow(name: string, minutes: readonly (number | null)[], options: RowOptions = {}): RawStandings["StandingsData"][number] {
	const {rating = 1200, competitions = 20, team = false, penalty = 0} = options;
	return {
		UserScreenName: name,
		OldRating: rating,
		Competitions: competitions,
		IsTeam: team,
		TaskResults: Object.fromEntries(minutes.map((minute, index) => [TASKS[index]?.id, {
			Status: minute === null ? 10 : 1,
			Elapsed: (minute ?? 0) * MINUTE_MS * 1_000_000,
			Penalty: minute === null ? 0 : penalty,
		}])),
	};
}

export function rawStandings(rows: RawStandings["StandingsData"]): RawStandings {
	return {
		TaskInfo: TASKS.map(({id, label, name}) => ({Assignment: label, TaskName: name, TaskScreenName: id})),
		StandingsData: rows,
	};
}
