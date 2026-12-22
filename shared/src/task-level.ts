/** おおよその難しさを表す色。やさしいほうから並べる。 */
const LEVELS = ["black", "gray", "brown", "green", "cyan", "blue", "yellow", "orange", "red", "bronze", "silver", "gold"] as const;
export type TaskLevel = typeof LEVELS[number];

/** 問題の記号から、難しさの見当が付くコンテストの種類。 */
export type LeveledContest = "ABC" | "ARC" | "AGC" | "AWC";

/** A 問題の色。B 問題から後は、LEVELS の順に続く。ARC は F が赤、AGC は F が金になる。 */
const FIRST: Readonly<Record<LeveledContest, TaskLevel>> = {ABC: "black", ARC: "green", AGC: "yellow", AWC: "black"};

/** 問題の記号に合わせた色。回によって問題数が違っても、同じ記号は同じ色にする。金より後ろは金のままにする。 */
export function taskLevelOf(kind: LeveledContest, letter: string): TaskLevel {
	const index = LEVELS.indexOf(FIRST[kind]) + letter.charCodeAt(0) - "A".charCodeAt(0);
	return LEVELS[Math.min(index, LEVELS.length - 1)]!;
}
