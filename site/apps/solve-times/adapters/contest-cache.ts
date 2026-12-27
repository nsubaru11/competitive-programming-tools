import {createUserCache, type UserCache} from "@cp-tools/shared/site";
import type {AttendedContests} from "../load-user";

type PackedContest = readonly [id: string, start: number, end: number, rated: 0 | 1];

/** 成績にあるコンテストの保存先。提出は、ほかのツールと共用の場所に保存する。 */
export function createContestCache(storage: Storage): UserCache<AttendedContests> {
	return createUserCache<AttendedContests, readonly PackedContest[]>(storage, {
		name: "solve-times",
		format: 2,
		pack: ({contests}) => contests.map(({id, start, end, rated}) => [id, start, end, rated ? 1 : 0]),
		unpack: (head, contests) => ({...head, contests: contests.map(([id, start, end, rated]) => ({id, start, end, rated: rated === 1}))}),
	});
}
