import {afterAll, expect, setSystemTime, test} from "bun:test";
import {createHistoryCache, MemoryStorage, type ProblemsSubmission} from "@cp-tools/shared/site";
import {createContestCache} from "../../apps/solve-times/adapters/contest-cache";
import {weekdayContests} from "../../apps/solve-times/domain/awc";
import type {Contest} from "../../apps/solve-times/domain/contest";
import {recordOf, type ContestRecord} from "../../apps/solve-times/domain/record";
import {loadUser, type ProblemsApi} from "../../apps/solve-times/load-user";
import {createFakeApi, submission} from "./fake-api";

const MINUTE = 60;
const DAY = 24 * 60 * MINUTE;
const at = (text: string): number => Date.parse(`${text}+09:00`) / 1000;
const FIRST = at("2025-06-07T21:00");
const LAST = at("2026-12-22T23:00");

let seed = 20261222;

/** 0以上1未満の数。失敗を再現できるように、毎回同じ並びにする。 */
function random(): number {
	seed = (seed * 1103515245 + 12345) % 2147483648;
	return seed / 2147483648;
}

function randomInt(from: number, to: number): number {
	return from + Math.floor(random() * (to - from + 1));
}

/** 提出と、AtCoder Problems に反映される時刻。 */
type Delayed = {readonly submission: ProblemsSubmission; readonly visibleAt: number};
type Person = {readonly attended: readonly Contest[]; readonly submissions: readonly Delayed[]};

/** 出た回と提出を作る。awcRate は、AWC に出る割合。 */
function createPerson(awcRate: number): Person {
	const attended: Contest[] = [];
	for (let start = FIRST, round = 409; start < LAST; start += 7 * DAY, round++) {
		if (random() < 0.7) attended.push({id: `abc${round}`, start, end: start + 100 * MINUTE, rated: random() < 0.7});
		if (random() < 0.4) attended.push({id: `arc${round - 210}`, start: start + DAY, end: start + DAY + 120 * MINUTE, rated: random() < 0.7});
	}
	const weekdays = weekdayContests(LAST);
	const times: {readonly contest: Contest; readonly time: number}[] = [];
	for (const contest of [...attended, ...weekdays.filter(() => random() < awcRate)]) {
		for (let count = randomInt(0, 12); count > 0; count--) times.push({contest, time: randomInt(contest.start, contest.end - 1)});
	}
	// コンテストの後の練習
	const all = [...attended, ...weekdays];
	for (let count = randomInt(0, 4000); count > 0; count--) {
		const contest = all[randomInt(0, all.length - 1)]!;
		times.push({contest, time: randomInt(contest.end, LAST)});
	}
	const submissions = times.toSorted((a, b) => a.time - b.time).map(({contest, time}, i) => ({
		submission: submission(i + 1, time, contest.id, "abcdefg"[randomInt(0, 6)]!, random() < 0.5 ? "AC" : random() < 0.8 ? "WA" : "CE"),
		// 1割の提出は、反映が最大で2日遅れる
		visibleAt: time + (random() < 0.1 ? randomInt(0, 2 * DAY) : MINUTE),
	}));
	return {attended, submissions};
}

/** now の時点で見えるデータを返す API。requests 回だけ提出を返し、その後は失敗する。 */
function apiAt({attended, submissions}: Person, now: number, requests: number): ProblemsApi {
	const api = createFakeApi({
		attended: attended.filter(({end}) => end <= now),
		submissions: submissions.filter(({visibleAt}) => visibleAt <= now).map(delayed => delayed.submission),
	});
	return {
		...api,
		submissions: async (...request) => {
			if (api.requests.length >= requests) throw new Error("stopped");
			return api.submissions(...request);
		},
	};
}

/** すべての提出から、まとめて計算した記録。 */
function expectedRecords({attended, submissions}: Person): readonly ContestRecord[] {
	const all = submissions.map(delayed => delayed.submission);
	return [...attended, ...weekdayContests(LAST)].map(contest => recordOf(contest, all)).filter(({solves}) => solves.length > 0).toSorted((a, b) => a.start - b.start);
}

/** now に取得し、解いた記録を返す。途中で止まれば null。進み具合が戻ったり、読む間に記録が減ったり、保存した分に解いた記録が無いまま渡したりしないことも確かめる。 */
async function load(person: Person, storage: Storage, now: number, requests = Infinity): Promise<readonly ContestRecord[] | null> {
	setSystemTime(now * 1000);
	let ratio = 0;
	let count = 0;
	try {
		const {records} = await loadUser("someone", {
			api: apiAt(person, now, requests),
			contests: createContestCache(storage),
			histories: createHistoryCache(storage),
			signal: new AbortController().signal,
			onProgress: ({data, reading}) => {
				expect(data.records.length).toBeGreaterThanOrEqual(count);
				count = data.records.length;
				if (!reading) {
					expect(data.records.some(({solves}) => solves.length > 0)).toBeTrue();
					return;
				}
				expect(reading.ratio).toBeWithin(ratio, 1 + Number.EPSILON);
				({ratio} = reading);
			},
		});
		return records.filter(({solves}) => solves.length > 0);
	} catch (error) {
		if (error instanceof Error && error.message === "stopped") return null;
		throw error;
	}
}

afterAll(() => {
	setSystemTime();
});

test.each([0, 0.1, 0.5, 1])("取得を何度止めても、日を置いて読み足しても、まとめて計算した記録と同じになる（AWC に出る割合 %p）", async awcRate => {
	for (let people = 0; people < 8; people++) {
		const person = createPerson(awcRate);
		const storage = new MemoryStorage();
		for (let now = at("2026-05-01T12:00") + randomInt(0, 60) * DAY; now < LAST; now += randomInt(1, 40) * DAY) {
			for (let tries = randomInt(0, 3); tries > 0; tries--) await load(person, storage, now, randomInt(0, 3));
			await load(person, storage, now);
		}
		expect(await load(person, storage, LAST + 3 * DAY)).toEqual(expectedRecords(person) as ContestRecord[]);
	}
});
