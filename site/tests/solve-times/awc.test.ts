import {expect, test} from "bun:test";
import {scheduleEdition, weekdayContests, type Schedule} from "../../apps/solve-times/domain/awc";

const at = (text: string): number => Date.parse(`${text}+09:00`) / 1000;
const minutes = ({start, end}: {start: number; end: number}): number => (end - start) / 60;

test("第1回から、平日の20時に1回ずつ開かれたとして時刻を計算する", () => {
	const contests = weekdayContests(at("2026-12-22T23:00"));
	expect(contests).toHaveLength(227);
	expect(contests[0]).toEqual({id: "awc0001", start: at("2026-02-09T20:00"), end: at("2026-02-09T21:30"), rated: false});
	// 第5回は金曜日で、第6回は週明けの月曜日になる
	expect(contests[5]).toEqual({id: "awc0006", start: at("2026-02-16T20:00"), end: at("2026-02-16T21:00"), rated: false});
	expect(contests.at(-1)).toEqual({id: "awc0227", start: at("2026-12-22T20:00"), end: at("2026-12-22T21:00"), rated: false});
});

test("最初の5回と、第100回から50回ごとの回は、長くする", () => {
	const contests = weekdayContests(at("2026-12-22T23:00"));
	const long = contests.filter(contest => minutes(contest) !== 60).map(contest => [contest.id, minutes(contest)]);
	expect(long).toEqual([
		["awc0001", 90], ["awc0002", 90], ["awc0003", 90], ["awc0004", 90], ["awc0005", 90],
		["awc0100", 150], ["awc0150", 150], ["awc0200", 150],
	]);
});

test("終わっていない回は含めない", () => {
	expect(weekdayContests(at("2026-02-09T21:29:59"))).toHaveLength(0);
	expect(weekdayContests(at("2026-02-09T21:30"))).toHaveLength(1);
});

test("休みの日を飛ばし、回の番号を続ける", () => {
	const schedule: Schedule = {firstStart: "2026-12-30T20:00:00+09:00", minutes: 60, exceptions: [], daysOff: ["2026-12-31", "2027-01-01"]};
	expect(weekdayContests(at("2027-01-05T00:00"), schedule).map(({id, start}) => [id, start])).toEqual([
		["awc0001", at("2026-12-30T20:00")],
		["awc0002", at("2027-01-04T20:00")],
	]);
});

test("日程のデータを直すと、番号が変わる", () => {
	const schedule: Schedule = {firstStart: "2026-12-30T20:00:00+09:00", minutes: 60, exceptions: [], daysOff: ["2026-12-31"]};
	const editions = [
		schedule,
		{...schedule, daysOff: ["2026-12-31", "2027-01-01"]},
		{...schedule, daysOff: ["2027-01-01"]},
		{...schedule, exceptions: [{from: 1, to: 1, every: 1, minutes: 90}]},
	].map(scheduleEdition);
	expect(new Set(editions).size).toBe(4);
	expect(scheduleEdition({...schedule})).toBe(editions[0]!);
});
