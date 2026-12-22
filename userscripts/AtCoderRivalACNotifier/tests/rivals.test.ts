import {describe, expect, test} from "bun:test";
import {countSolved, createPeerGroup, desktopMessage, formatElapsed, latestStages, pageMessages, peerSolves, preferOfficial, type Solve, solveKey, solverOf, solvesOf, solvesUntil, stageOf} from "../src/rivals";
import {MINUTE_MS, participant, TASKS} from "./fixtures";

describe("レートの近い人たち", () => {
	const group = createPeerGroup(Array.from({length: 11}, (_, index) => {
		return participant(`user${index}`, [11 - index, index < 6 ? 10 * (index + 1) : null, index < 5 ? 60 : null]);
	}), TASKS)!;

	const reached = peerSolves({rating: 1200, gap: 100}, group, TASKS);

	test("1/4、半数、3/4 が AC した時刻を1回ずつの AC とし、届かない段階は含めない", () => {
		expect(reached.map(({task, stage, elapsedMs}) => [task.label, stage, elapsedMs / MINUTE_MS])).toEqual([
			["A", 1, 3],
			["A", 2, 6],
			["A", 3, 9],
			["B", 1, 30],
			["B", 2, 60],
			["C", 1, 60],
		]);
		expect(reached.slice(0, 3).map(solverOf)).toEqual(["レート1200±100の1/4がAC", "レート1200±100の半数がAC", "レート1200±100の3/4がAC"]);
		expect(new Set(reached.map(solveKey)).size).toBe(6);
	});

	test("メーターの段階は、通知と同じ人数で変わる", () => {
		expect([0, 2, 3, 5, 6, 8, 9, 11].map(solved => stageOf(solved, 11))).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
	});

	test("同じ問題の複数の段階が重なったら、上の段階だけを残す", () => {
		const alice = solvesOf([participant("alice", [1])], TASKS);
		expect(latestStages([...alice, ...reached]).map(solveKey)).toEqual([
			"alice/abc350_a",
			"レート1200±100/abc350_a/3",
			"レート1200±100/abc350_b/2",
			"レート1200±100/abc350_c/1",
		]);
	});

	test("経過時間までに AC した人数を数える", () => {
		expect([0, 1, 6, 100].map(minutes => countSolved(group, "abc350_a", minutes * MINUTE_MS))).toEqual([0, 1, 6, 11]);
		expect(countSolved(group, "abc350_z", Infinity)).toBe(0);
	});

	test("参加者が10人に満たなければ作らない", () => {
		expect(createPeerGroup(Array.from({length: 9}, () => participant("user", [1])), TASKS)).toBeNull();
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
		expect(solvesUntil(10 * MINUTE_MS, solvesOf(people, TASKS)).map(solveKey)).toEqual(["alice/abc350_a", "bob/abc350_c", "bob/abc350_a"]);
	});
});

const solves = (count: number): readonly Solve[] => {
	const people = Array.from({length: count}, (_, index) => participant(`user${index}`, [index + 1]));
	return solvesUntil(Infinity, solvesOf(people, TASKS));
};

describe("formatElapsed", () => {
	test("1時間を超えても分で数える", () => {
		expect(formatElapsed(75 * MINUTE_MS + 4999)).toBe("75:04");
	});
});

describe("pageMessages", () => {
	const keysOf = (messages: ReturnType<typeof pageMessages>) => messages.map(groups => groups.map(group => group.solves.map(solveKey)));

	test("3件までは1件ずつ出す", () => {
		expect(keysOf(pageMessages(solves(3)))).toEqual([[["user0/abc350_a"]], [["user1/abc350_a"]], [["user2/abc350_a"]]]);
	});

	test("4件以上は1つにまとめ、問題ごとに並べる", () => {
		const people = [participant("alice", [1, 5]), participant("bob", [3, 2])];
		expect(keysOf(pageMessages(solvesUntil(Infinity, solvesOf(people, TASKS))))).toEqual([
			[["alice/abc350_a", "bob/abc350_a"], ["bob/abc350_b", "alice/abc350_b"]],
		]);
	});
});

describe("desktopMessage", () => {
	test("1件なら問題を開けるようにし、2件以上は1つにまとめる", () => {
		expect(desktopMessage([])).toBeNull();
		const [first, second] = solves(2);
		expect(desktopMessage([{...first!, penalty: 1}])).toEqual({title: "A user0 1:00(1)", text: "Problem A", taskId: "abc350_a"});
		expect(desktopMessage([first!, second!])).toEqual({title: "2 件の AC", text: "A user0 1:00\nA user1 2:00"});
	});

	test("5件目からは件数だけを出す", () => {
		expect(desktopMessage(solves(6))?.text.split("\n").at(-1)).toBe("ほか 2 件");
	});
});
