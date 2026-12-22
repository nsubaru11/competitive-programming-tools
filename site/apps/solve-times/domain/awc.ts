import awc from "../data/awc.json";
import type {Contest} from "./contest";

const MINUTE = 60;
const DAY = 24 * 60 * MINUTE;
const JST = 9 * 60 * MINUTE;

/** AWC（AtCoder Weekday Contest）の日程。data/awc.json に置く。 */
export type Schedule = {
	readonly firstStart: string;
	/** ふだんの長さ（分）。 */
	readonly minutes: number;
	/** 長さが違う回。from 回から to 回まで（null は終わりなし）、every 回ごとに当てはまる。 */
	readonly exceptions: readonly {readonly from: number; readonly to: number | null; readonly every: number; readonly minutes: number}[];
	/** 開かれなかった平日（日本時間の `2026-12-31` の形）。祝日にも開かれるので、休みだった日だけを書く。 */
	readonly daysOff: readonly string[];
};

/** 日程のデータから作る番号。データを直すと変わるので、直す前の日程で読んだ記録を見分けられる。 */
export function scheduleEdition(schedule: Schedule = awc): number {
	return [...JSON.stringify(schedule)].reduce((sum, character) => (sum * 31 + character.charCodeAt(0)) >>> 0, 0);
}

function isHeld(start: number, {daysOff}: Schedule): boolean {
	const date = new Date((start + JST) * 1000);
	const isWeekend = date.getUTCDay() === 0 || date.getUTCDay() === 6;
	return !isWeekend && !daysOff.includes(date.toISOString().slice(0, 10));
}

function minutesOf(round: number, {minutes, exceptions}: Schedule): number {
	const exception = exceptions.find(({from, to, every}) => round >= from && round <= (to ?? Infinity) && (round - from) % every === 0);
	return exception?.minutes ?? minutes;
}

/**
 * 指定した時刻までに終わった AWC を、古い順に並べる。
 * レートが付かず成績に載らないが、平日に1回ずつ同じ時刻に開かれるので、回の番号から時刻を計算できる。
 * 休みの日が漏れていると、実際より早い日になる。開始前の提出は無いので、記録が出なくなるだけで、間違った時間にはならない。
 */
export function weekdayContests(until: number, schedule: Schedule = awc): readonly Contest[] {
	const contests: Contest[] = [];
	for (let start = Date.parse(schedule.firstStart) / 1000; start < until; start += DAY) {
		if (!isHeld(start, schedule)) continue;
		const round = contests.length + 1;
		const end = start + minutesOf(round, schedule) * MINUTE;
		if (end > until) break;
		contests.push({id: `awc${String(round).padStart(4, "0")}`, start, end, rated: false});
	}
	return contests;
}
