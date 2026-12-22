import {beforeEach, describe, expect, spyOn, test} from "bun:test";
import {solveKey} from "../src/rivals";
import type {Board, Participant, PeerRange, StandingsQuery, StandingsSlice} from "../src/standings";
import type {Settings} from "../src/storage";
import {type Attention, findSession, holdLease, RivalWatcher, type Session} from "../src/watcher";
import {MINUTE_MS, participant, TASKS} from "./fixtures";

const DEFAULTS: Settings = {live: true, virtual: true, desktop: true, peerRating: null, peerGap: 100, muted: []};
const START = 10_000 * MINUTE_MS;
const LIVE: Session = {id: "abc350", kind: "live", contestId: "abc350", startMs: START, endMs: START + 100 * MINUTE_MS};
const VIRTUAL: Session = {...LIVE, id: `abc350@${START}`, kind: "virtual"};
const FOCUSED: Attention = {focused: true, visible: true};
const HIDDEN: Attention = {focused: false, visible: false};
const INTERVAL_MS = 90_000;

type Boards = Partial<Record<Board, readonly Participant[]>> & {peers?: readonly Participant[]};

/** 順位表とタブを差し替えて、時刻を進めながら動かす。 */
function createScene(session: Session, boards: Boards, initial: Partial<Settings> = {}) {
	const scene = {
		boards,
		settings: {...DEFAULTS, ...initial},
		favorites: ["alice", "bob"] as readonly string[],
		failing: false,
		reads: [] as Array<{board: Board; names: readonly string[]; peerRange: PeerRange | null}>,
		announced: [] as string[][],
		unavailable: [] as PeerRange[],
		openTab(tab: string) {
			const read = async (_contestId: string, board: Board, query: StandingsQuery): Promise<StandingsSlice> => {
				scene.reads.push({board, ...query});
				if (scene.failing) throw new Error("HTTP 503");
				const people = (scene.boards[board] ?? []).filter(({name}) => query.names.includes(name));
				return {tasks: TASKS, people, peers: query.peerRange === null ? [] : scene.boards.peers ?? []};
			};
			const watcher = new RivalWatcher({
				session,
				tab,
				read,
				settings: () => scene.settings,
				favorites: () => scene.favorites,
				onSolved: solves => void scene.announced.push(solves.map(solveKey)),
				onPeerUnavailable: range => void scene.unavailable.push(range),
			});
			/** 開始から elapsedMs の時刻に1回動かし、読み取りが終わるのを待つ。 */
			return async (elapsedMs: number, attention = FOCUSED): Promise<boolean> => {
				const active = watcher.tick(START + elapsedMs, attention);
				await new Promise(resolve => setTimeout(resolve));
				return active;
			};
		},
	};
	return scene;
}

const warn = spyOn(console, "warn");
spyOn(Math, "random").mockReturnValue(0.5);

beforeEach(() => {
	warn.mockReset();
});

describe("コンテスト中", () => {
	test("開始の直後は読まず、新しい AC だけを1回ずつ知らせる", async () => {
		const scene = createScene(LIVE, {official: [participant("alice", [1])]});
		const tick = scene.openTab("tab");
		await tick(1000);
		expect(scene.reads).toHaveLength(0);

		await tick(INTERVAL_MS);
		await tick(INTERVAL_MS + 1000);
		expect(scene.announced).toEqual([["alice/abc350_a"]]);

		scene.boards = {official: [participant("alice", [1, 2]), participant("bob", [2])]};
		await tick(2 * INTERVAL_MS - 1000);
		expect(scene.reads).toHaveLength(1);
		await tick(2 * INTERVAL_MS);
		await tick(2 * INTERVAL_MS + 1000);
		expect(scene.reads).toEqual([
			{board: "official", names: ["alice", "bob"], peerRange: null},
			{board: "official", names: ["alice", "bob"], peerRange: null},
		]);
		expect(scene.announced.slice(1)).toEqual([["alice/abc350_b", "bob/abc350_a"]]);
	});

	test("レートの相手は作らない", async () => {
		const scene = createScene(LIVE, {}, {peerRating: 1200});
		await scene.openTab("tab")(INTERVAL_MS);
		expect(scene.reads).toEqual([{board: "official", names: ["alice", "bob"], peerRange: null}]);
	});

	test("OFF にした人の AC は、ON に戻したときに知らせる", async () => {
		const scene = createScene(LIVE, {official: [participant("alice", [1]), participant("bob", [1])]}, {muted: ["alice"]});
		const tick = scene.openTab("tab");
		await tick(INTERVAL_MS);
		await tick(INTERVAL_MS + 1000);
		expect(scene.announced).toEqual([["bob/abc350_a"]]);

		scene.settings = {...scene.settings, muted: []};
		await tick(INTERVAL_MS + 2000);
		expect(scene.announced.slice(1)).toEqual([["alice/abc350_a"]]);
	});

	test("終了の後に1回だけ読み、結果を知らせて止まる", async () => {
		const scene = createScene(LIVE, {official: []});
		const [first, second] = [scene.openTab("first"), scene.openTab("second")];
		await first(99 * MINUTE_MS);
		scene.boards = {official: [participant("alice", [100])]};
		expect(await first(101 * MINUTE_MS)).toBe(true);
		expect(await first(101 * MINUTE_MS + 1000)).toBe(false);
		expect(await second(103 * MINUTE_MS)).toBe(false);
		expect(scene.announced).toEqual([["alice/abc350_a"]]);
		expect(scene.reads).toHaveLength(2);
	});

	test("読めなければ間隔を延ばし、画面には何も知らせない", async () => {
		const scene = createScene(LIVE, {official: [participant("alice", [1])]});
		scene.failing = true;
		const tick = scene.openTab("tab");
		await tick(INTERVAL_MS);
		await tick(2 * INTERVAL_MS);
		expect(scene.reads).toHaveLength(1);
		await tick(INTERVAL_MS + 160_000);
		expect(scene.reads).toHaveLength(2);
		await tick(INTERVAL_MS + 160_000 + 319_000);
		expect(scene.reads).toHaveLength(2);
		expect(warn).toHaveBeenCalledTimes(2);
		expect(scene.announced).toEqual([]);
	});

	test("設定で切るか、お気に入りが空なら読まない", async () => {
		const scene = createScene(LIVE, {}, {live: false});
		const tick = scene.openTab("tab");
		await tick(INTERVAL_MS);
		scene.settings = DEFAULTS;
		scene.favorites = [];
		await tick(INTERVAL_MS + 1000);
		expect(scene.reads).toHaveLength(0);
	});
});

describe("バーチャル参加中", () => {
	test("自分の経過時間が相手の AC の時刻に達したら知らせる", async () => {
		const scene = createScene(VIRTUAL, {official: [participant("alice", [3, 8])]});
		const tick = scene.openTab("tab");
		await tick(0);
		await tick(3 * MINUTE_MS - 1);
		expect(scene.announced).toEqual([]);
		await tick(3 * MINUTE_MS);
		await tick(8 * MINUTE_MS);
		expect(scene.announced).toEqual([["alice/abc350_a"], ["alice/abc350_b"]]);
	});

	test("両方に参加した人は本番を使い、本番は1回、バーチャルは残りの人だけを繰り返し読む", async () => {
		const scene = createScene(VIRTUAL, {official: [participant("alice", [5])], virtual: [participant("alice", [1]), participant("bob", [2])]});
		const tick = scene.openTab("tab");
		await tick(0);
		await tick(4 * MINUTE_MS);
		await tick(5 * MINUTE_MS);
		expect(scene.announced).toEqual([["bob/abc350_a"], ["alice/abc350_a"]]);
		expect(scene.reads).toEqual([
			{board: "official", names: ["alice", "bob"], peerRange: null},
			{board: "virtual", names: ["bob"], peerRange: null},
			{board: "virtual", names: ["bob"], peerRange: null},
		]);
	});

	test("全員が本番に参加していれば、バーチャルの順位表は読まない", async () => {
		const scene = createScene(VIRTUAL, {official: [participant("alice", [5]), participant("bob", [5])]});
		await scene.openTab("tab")(0);
		expect(scene.reads.map(({board}) => board)).toEqual(["official"]);
	});

	test("お気に入りが空でも、レートの相手の AC を知らせる", async () => {
		const peers = Array.from({length: 10}, () => participant("user", [4]));
		const scene = createScene(VIRTUAL, {peers}, {peerRating: 1200});
		scene.favorites = [];
		const tick = scene.openTab("tab");
		await tick(0);
		await tick(4 * MINUTE_MS);
		expect(scene.announced).toEqual([["レート 1200 の相手/abc350_a"]]);
		expect(scene.reads).toHaveLength(1);
	});

	test("レートの相手を作れなければ、1回だけ知らせる", async () => {
		const scene = createScene(VIRTUAL, {}, {peerRating: 3900});
		const tick = scene.openTab("tab");
		await tick(0);
		await tick(INTERVAL_MS);
		expect(scene.unavailable).toEqual([{rating: 3900, gap: 100}]);
	});

	test("レートの幅を変えたら、本番の順位表を読み直して相手を作り直す", async () => {
		const peers = Array.from({length: 10}, () => participant("user", [4]));
		const scene = createScene(VIRTUAL, {}, {peerRating: 1200});
		scene.favorites = [];
		const tick = scene.openTab("tab");
		await tick(0);
		scene.settings = {...scene.settings, peerGap: 300};
		scene.boards = {peers};
		await tick(INTERVAL_MS);
		await tick(4 * MINUTE_MS);
		expect(scene.reads.map(({peerRange}) => peerRange?.gap)).toEqual([100, 300]);
		expect(scene.announced).toEqual([["レート 1200 の相手/abc350_a"]]);
	});

	test("途中で開いたタブは、読み取った結果を使って、それまでの AC をまとめて知らせる", async () => {
		const scene = createScene(VIRTUAL, {official: [participant("alice", [1, 2]), participant("bob", [3])]});
		await scene.openTab("first")(0);
		await scene.openTab("second")(MINUTE_MS + 20_000);
		await scene.openTab("third")(10 * MINUTE_MS);
		expect(scene.announced).toEqual([["alice/abc350_a"], ["alice/abc350_b", "bob/abc350_a"]]);
		expect(scene.reads.filter(({board}) => board === "official")).toHaveLength(1);
	});

	test("開始前は待ち、終了で止まる", async () => {
		const scene = createScene(VIRTUAL, {official: [participant("alice", [100])]});
		const tick = scene.openTab("tab");
		expect(await tick(-1)).toBe(true);
		expect(scene.reads).toHaveLength(0);
		await tick(0);
		expect(await tick(100 * MINUTE_MS)).toBe(false);
		expect(scene.announced).toEqual([["alice/abc350_a"]]);
	});
});

describe("複数のタブ", () => {
	test("操作中のタブだけが知らせる", async () => {
		const scene = createScene(VIRTUAL, {official: [participant("alice", [1]), participant("bob", [1])]});
		const [background, focused] = [scene.openTab("background"), scene.openTab("focused")];
		await background(0, HIDDEN);
		await focused(MINUTE_MS - 1000);
		expect(await background(MINUTE_MS, HIDDEN)).toBe(true);
		expect(scene.announced).toEqual([]);
		await focused(MINUTE_MS);
		expect(scene.announced).toHaveLength(1);
		expect(scene.reads).toHaveLength(1);
	});

	test("隠れたタブでは、デスクトップ通知を出さないなら、戻るまで待つ", async () => {
		const scene = createScene(VIRTUAL, {official: [participant("alice", [1, 2])]}, {desktop: false});
		const tick = scene.openTab("tab");
		await tick(0, HIDDEN);
		await tick(5 * MINUTE_MS, HIDDEN);
		expect(scene.announced).toEqual([]);
		await tick(5 * MINUTE_MS + 1000);
		expect(scene.announced).toEqual([["alice/abc350_a", "alice/abc350_b"]]);
	});
});

describe("holdLease", () => {
	test("担当のタブが閉じたら、期限の後に別のタブが引き継ぐ", () => {
		expect(holdLease("abc350", "first", 0, false)).toBe(true);
		expect(holdLease("abc350", "second", 4999, false)).toBe(false);
		expect(holdLease("abc350", "second", 5000, false)).toBe(true);
		expect(holdLease("abc350", "first", 5001, false)).toBe(false);
	});

	test("操作中のタブは、期限を待たずに担当になる", () => {
		holdLease("abc350", "first", 0, false);
		expect(holdLease("abc350", "second", 1, true)).toBe(true);
	});
});

describe("findSession", () => {
	const period = {startMs: 0, endMs: 100 * MINUTE_MS};
	const AFTER = 1000 * MINUTE_MS;

	test("終了までは本番、終了の後はバーチャル参加の間だけを対象にする", () => {
		expect(findSession("abc350", period, 0, null)?.kind).toBe("live");
		expect(findSession("abc350", period, AFTER, null)).toBeNull();
		expect(findSession("abc350", period, AFTER, AFTER)).toEqual({
			id: `abc350@${AFTER}`,
			kind: "virtual",
			contestId: "abc350",
			startMs: AFTER,
			endMs: AFTER + 100 * MINUTE_MS,
		});
		expect(findSession("abc350", period, AFTER + 100 * MINUTE_MS, AFTER)).toBeNull();
	});

	test("ヒューリスティックと、1日を超えるコンテストは対象にしない", () => {
		expect(findSession("ahc050", period, 0, null)).toBeNull();
		expect(findSession("practice2", {startMs: 0, endMs: 10_000 * MINUTE_MS}, 0, null)).toBeNull();
	});
});
