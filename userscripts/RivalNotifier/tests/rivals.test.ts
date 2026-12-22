import {describe, expect, test} from "bun:test";
import {createPeer, desktopMessage, formatElapsed, pageMessages, preferOfficial, type Solve, solveKey, solvesUntil} from "../src/rivals";
import {MINUTE_MS, participant, TASKS} from "./fixtures";

describe("createPeer", () => {
	test("半数が AC した時刻を相手の AC とし、半数に届かない問題は解けなかったことにする", () => {
		const peers = Array.from({length: 10}, (_, index) => {
			return participant(`user${index}`, [index + 1, index < 5 ? 10 * (index + 1) : null, index < 4 ? 60 : null]);
		});
		expect(createPeer(1200, peers, TASKS)).toEqual({
			name: "レート 1200 の相手",
			submitted: true,
			solved: {
				abc350_a: {elapsedMs: 5 * MINUTE_MS, penalty: 0},
				abc350_b: {elapsedMs: 50 * MINUTE_MS, penalty: 0},
			},
		});
	});

	test("参加者が10人に満たなければ作らない", () => {
		expect(createPeer(1200, Array.from({length: 9}, () => participant("user", [1])), TASKS)).toBeNull();
	});
});

describe("preferOfficial", () => {
	test("両方に参加した人は本番を使い、登録だけの人はバーチャルを使う", () => {
		const official = [participant("alice", [5]), participant("bob", [], false)];
		const virtual = [participant("alice", [1]), participant("bob", [2]), participant("carol", [3])];
		expect(preferOfficial(official, virtual)).toEqual([participant("alice", [5]), participant("bob", [2]), participant("carol", [3])]);
	});
});

describe("solvesUntil", () => {
	test("経過時間までの AC を、人をまたいで早い順に並べる", () => {
		const people = [participant("alice", [3, 20]), participant("bob", [10, null, 5])];
		expect(solvesUntil(10 * MINUTE_MS, people, TASKS).map(solveKey)).toEqual(["alice/abc350_a", "bob/abc350_c", "bob/abc350_a"]);
	});
});

const solves = (count: number): readonly Solve[] => {
	const people = Array.from({length: count}, (_, index) => participant(`user${index}`, [index + 1]));
	return solvesUntil(Infinity, people, TASKS);
};

describe("formatElapsed", () => {
	test("1時間を超えても分で数える", () => {
		expect(formatElapsed(75 * MINUTE_MS + 4999)).toBe("75:04");
	});
});

describe("pageMessages", () => {
	test("3件までは1件ずつ出し、ペナルティがあれば添える", () => {
		const [first, ...rest] = solves(3);
		expect(pageMessages([{...first!, penalty: 1}, ...rest])).toEqual([
			{title: "user0 が A を AC", detail: "Problem A・1:00・ペナルティ 1", taskId: "abc350_a"},
			{title: "user1 が A を AC", detail: "Problem A・2:00", taskId: "abc350_a"},
			{title: "user2 が A を AC", detail: "Problem A・3:00", taskId: "abc350_a"},
		]);
	});

	test("4件以上は1つにまとめ、全件を並べる", () => {
		const messages = pageMessages(solves(4));
		expect(messages).toHaveLength(1);
		expect(messages[0]?.title).toBe("4 件の AC");
		expect(messages[0]?.detail).toBe("user0、user1、user2、user3");
		expect(messages[0]?.lines).toHaveLength(4);
		expect(messages[0]?.lines?.[0]).toBe("user0 が A を AC（1:00）");
	});
});

describe("desktopMessage", () => {
	test("1件なら問題を開けるようにし、2件以上は1つにまとめる", () => {
		expect(desktopMessage([])).toBeNull();
		expect(desktopMessage(solves(1))?.taskId).toBe("abc350_a");
		expect(desktopMessage(solves(2))).toEqual({title: "2 件の AC", detail: "user0 が A を AC（1:00）\nuser1 が A を AC（2:00）"});
	});

	test("5件目からは件数だけを出す", () => {
		expect(desktopMessage(solves(6))?.detail.split("\n").at(-1)).toBe("ほか 2 件");
	});
});
