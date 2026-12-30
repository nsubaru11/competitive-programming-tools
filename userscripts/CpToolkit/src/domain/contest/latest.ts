export type LatestContestCatalog = {
	readonly menuTargets: readonly string[];
	readonly cacheMinutes: number;
};

/** コンテスト名の前に付く部門の丸や対象の色の丸など。色はサイトのクラスに任せる。 */
export type ContestMark = {
	readonly text: string;
	readonly className: string;
	readonly title: string;
};

/** 一覧に出すコンテスト。 */
export type LatestContest = {
	readonly id: string;
	readonly name: string;
	readonly marks: readonly ContestMark[];
};

export type ScheduledContest = LatestContest & {
	readonly startMs: number;
	readonly endMs: number;
};

export type ContestLists = {
	/** ホームの「次のコンテスト」の表。1つのカテゴリに複数あることがある。 */
	readonly next: readonly LatestContest[];
	/** 開催中と予定のコンテスト。長さが分かるので、読んだ後に始まるものや終わるものも見分けられる。 */
	readonly schedule: readonly ScheduledContest[];
};

/** 指定した時刻に開催中のコンテストと、次回のコンテストに分ける。次回の表に残る開催中と終了後のものは、次回から除く。 */
export function splitByTime({next, schedule}: ContestLists, now: number): {
	readonly running: readonly LatestContest[];
	readonly next: readonly LatestContest[];
} {
	// 同じコンテストが2つの表にあっても、1件にまとめる
	const started = new Map(schedule.filter(({startMs}) => startMs <= now).map(contest => [contest.id, contest]));
	return {
		running: [...started.values()].filter(({endMs}) => now < endMs),
		next: next.filter(({id}) => !started.has(id)),
	};
}
