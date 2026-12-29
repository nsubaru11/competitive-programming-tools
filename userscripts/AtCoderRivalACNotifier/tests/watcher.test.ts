import {beforeEach, describe, expect, spyOn, test} from "bun:test";
import {solveKey} from "../src/rivals";
import {type Board, type Participant, type PeerRange, type PeerSelection, StandingsError, type StandingsQuery, type StandingsSlice, type UnreadableReason} from "../src/standings";
import type {Settings} from "../src/storage";
import {type Attention, findSession, holdLease, ResultCounter, RivalWatcher, type Session} from "../src/watcher";
import {MINUTE_MS, participant, TASKS} from "./fixtures";

const ON = {live: true, virtual: true};
const DEFAULTS: Settings = {favorites: ON, peer: ON, desktop: true, peerRating: null, peerGap: 100, mutedStages: [], muted: []};
const START = 10_000 * MINUTE_MS;
const LIVE: Session = {id: "abc350", kind: "live", contestId: "abc350", startMs: START, endMs: START + 100 * MINUTE_MS};
const VIRTUAL: Session = {...LIVE, id: `abc350@${START}`, kind: "virtual"};
const FOCUSED: Attention = {focused: true, visible: true};
const VISIBLE: Attention = {focused: false, visible: true};
const HIDDEN: Attention = {focused: false, visible: false};
const INTERVAL_MS = 90_000;
/** コンテストの開始から、最初と2回目に順位表を読むまでの時間。 */
const FIRST_READ_MS = 5000;
const SECOND_READ_MS = 62_500;
const BUSY = new StandingsError("HTTP 503", "busy");

type Boards = Partial<Record<Board, readonly Participant[]>> & {peers?: readonly Participant[]};

/** 順位表とタブを差し替えて、時刻を進めながら動かす。 */
function createScene(session: Session, boards: Boards, initial: Partial<Settings> = {}) {
	const read = async (_contestId: string, board: Board, query: StandingsQuery): Promise<StandingsSlice> => {
		scene.reads.push({board, ...query});
		if (scene.failure) throw scene.failure;
		const people = (scene.boards[board] ?? []).filter(({name}) => query.names.includes(name));
		const {peers: selection} = query;
		const peers = (scene.boards.peers ?? []).filter(({name}) => selection?.by !== "name" || selection.names.includes(name));
		return {tasks: TASKS, people, peers: selection ? peers : [], ongoing: board === "virtual" && scene.ongoing, rated: scene.rated, fixed: scene.fixed};
	};
	const scene = {
		boards,
		settings: {...DEFAULTS, ...initial},
		favorites: ["alice", "bob"] as readonly string[],
		/** 自分のいまのレート。 */
		ownRating: null as number | null,
		/** 順位表を読もうとしたときに投げる例外。 */
		failure: null as Error | null,
		/** レートの付くコンテスト。 */
		rated: true,
		/** レートが確定した。 */
		fixed: true,
		/** お気に入りの人が、いまバーチャル参加をしている。 */
		ongoing: false,
		reads: [] as Array<{board: Board; names: readonly string[]; peers: PeerSelection | null}>,
		announced: [] as string[][],
		unavailable: [] as Array<PeerRange & {reason: string}>,
		/** 知らせた、順位表を読めない理由。 */
		unreadable: [] as UnreadableReason[],
		openTab(tab: string) {
			const watcher = new RivalWatcher({
				session,
				tab,
				read,
				settings: () => scene.settings,
				favorites: () => scene.favorites,
				ownRating: () => scene.ownRating,
				onSolved: solves => void scene.announced.push(solves.map(solveKey)),
				onPeerUnavailable: (range, reason) => void scene.unavailable.push({...range, reason}),
				onUnreadable: reason => void scene.unreadable.push(reason),
			});
			/** 開始から elapsedMs の時刻に1回動かし、読み取りが終わるのを待つ。 */
			const tick = async (elapsedMs: number, attention = FOCUSED): Promise<boolean> => {
				const active = await watcher.tick(() => ({now: START + elapsedMs, attention}));
				await new Promise(resolve => setTimeout(resolve));
				return active;
			};
			/** 開始から elapsedMs の時刻の、A 問題の AC の人数。まだ読んでいなければ pending、メーターを出さないなら null。 */
			const solvedAt = (elapsedMs: number): number | "pending" | null => {
				const progress = watcher.progress("abc350_a", START + elapsedMs);
				return progress && (progress.counted?.solved ?? "pending");
			};
			return Object.assign(tick, {solvedAt});
		},
		/** 終わったコンテストの問題のページを開く。 */
		openResult(): ResultCounter {
			return new ResultCounter({contestId: session.contestId, read, settings: () => scene.settings, ownRating: () => scene.ownRating});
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
	test("開始の直後と約1分後に読み、その後は間隔を空けて、新しい AC だけを1回ずつ知らせる", async () => {
		const scene = createScene(LIVE, {});
		const tick = scene.openTab("tab");
		await tick(FIRST_READ_MS - 1000);
		expect(scene.reads).toHaveLength(0);
		await tick(FIRST_READ_MS);
		expect(scene.reads).toEqual([{board: "official", names: ["alice", "bob"], peers: null}]);

		scene.boards = {official: [participant("alice", [1])]};
		await tick(SECOND_READ_MS - 1000);
		expect(scene.reads).toHaveLength(1);
		await tick(SECOND_READ_MS);
		await tick(SECOND_READ_MS + 1000);
		expect(scene.announced).toEqual([["alice/abc350_a"]]);

		scene.boards = {official: [participant("alice", [1, 2]), participant("bob", [2])]};
		await tick(SECOND_READ_MS + INTERVAL_MS - 1000);
		expect(scene.reads).toHaveLength(2);
		await tick(SECOND_READ_MS + INTERVAL_MS);
		await tick(SECOND_READ_MS + INTERVAL_MS + 1000);
		expect(scene.announced.slice(1)).toEqual([["alice/abc350_b", "bob/abc350_a"]]);
	});

	test("開始の直後に読めなくても、2回目の時刻に読む", async () => {
		const scene = createScene(LIVE, {});
		const tick = scene.openTab("tab");
		scene.failure = BUSY;
		await tick(FIRST_READ_MS);
		await tick(SECOND_READ_MS - 1000);
		expect(scene.reads).toHaveLength(1);
		await tick(SECOND_READ_MS);
		expect(scene.reads).toHaveLength(2);
	});

	test("レートの相手は、最初に選んだ登録者を母数にして、段階に届いたら知らせる", async () => {
		const registered = (solved: number): readonly Participant[] => {
			return Array.from({length: 10}, (_, index) => participant(`user${index}`, index < solved ? [1] : []));
		};
		const late = Array.from({length: 10}, (_, index) => participant(`late${index}`, []));
		const scene = createScene(LIVE, {peers: registered(0)}, {peerRating: 1200});
		scene.favorites = [];
		const tick = scene.openTab("tab");
		await tick(FIRST_READ_MS);
		for (const [index, solved] of [2, 3, 4, 5].entries()) {
			scene.boards = {peers: [...registered(solved), ...late]};
			await tick(SECOND_READ_MS + index * INTERVAL_MS);
			await tick(SECOND_READ_MS + index * INTERVAL_MS + 1000);
		}
		expect(scene.announced).toEqual([["レート1200±100/abc350_a/1"], ["レート1200±100/abc350_a/2"]]);
		expect(scene.reads.map(({peers}) => peers?.by)).toEqual(["currentRating", "name", "name", "name", "name"]);
	});

	test("1回の読み取りで複数の段階に届いたら、上の段階だけを知らせる", async () => {
		const scene = createScene(LIVE, {peers: Array.from({length: 10}, () => participant("user", [1]))}, {peerRating: 1200});
		const tick = scene.openTab("tab");
		await tick(FIRST_READ_MS);
		await tick(FIRST_READ_MS + 1000);
		await tick(FIRST_READ_MS + 2000);
		expect(scene.announced).toEqual([["レート1200±100/abc350_a/3"]]);
	});

	test("レートの相手を作れないことは、何度読んでも1回だけ知らせる", async () => {
		const scene = createScene(LIVE, {}, {peerRating: 3900});
		const tick = scene.openTab("tab");
		await tick(FIRST_READ_MS);
		await tick(SECOND_READ_MS);
		expect(scene.reads).toHaveLength(2);
		expect(scene.unavailable).toEqual([{rating: 3900, gap: 100, reason: "few"}]);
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

	test("読めなければ間隔を延ばし、すぐには画面に知らせない", async () => {
		const scene = createScene(LIVE, {official: [participant("alice", [1])]});
		scene.failure = BUSY;
		const tick = scene.openTab("tab");
		await tick(INTERVAL_MS);
		await tick(2 * INTERVAL_MS);
		expect(scene.reads).toHaveLength(1);
		await tick(INTERVAL_MS + 160_000);
		expect(scene.reads).toHaveLength(2);
		await tick(INTERVAL_MS + 160_000 + 319_000);
		expect(scene.reads).toHaveLength(2);
		expect(warn).toHaveBeenCalledTimes(2);
		expect(scene.unreadable).toEqual([]);
	});

	test("3回続けて読めなければ、ページを移っても数え続け、画面に出ているタブで、最後の理由を1回だけ知らせる", async () => {
		const scene = createScene(LIVE, {});
		scene.failure = new StandingsError("Failed to fetch", "disconnected");
		await scene.openTab("first")(10 * MINUTE_MS);
		await scene.openTab("second")(20 * MINUTE_MS);
		const tick = scene.openTab("third");
		scene.failure = BUSY;
		await tick(30 * MINUTE_MS, HIDDEN);
		await tick(30 * MINUTE_MS + 1000, HIDDEN);
		expect(scene.reads).toHaveLength(3);
		expect(scene.unreadable).toEqual([]);
		await tick(30 * MINUTE_MS + 2000);
		await tick(41 * MINUTE_MS);
		await tick(41 * MINUTE_MS + 1000);
		expect(scene.reads).toHaveLength(4);
		expect(scene.unreadable).toEqual(["busy"]);

		// 一度読めたら、数え直す
		scene.failure = null;
		await tick(52 * MINUTE_MS);
		scene.failure = new Error("想定していない例外");
		for (const minutes of [60, 70, 80]) {
			await tick(minutes * MINUTE_MS);
			await tick(minutes * MINUTE_MS + 1000);
			expect(scene.unreadable).toEqual(minutes === 80 ? ["busy", "unexpected"] : ["busy"]);
		}
	});

	test("記録を1回保存できなくても、その後は読み続ける", async () => {
		const scene = createScene(LIVE, {});
		const tick = scene.openTab("tab");
		// 担当の記録は先に済ませ、次に読む時刻の保存だけを失敗させる
		holdLease(LIVE.id, "tab", START + INTERVAL_MS, FOCUSED);
		const stringify = spyOn(JSON, "stringify").mockImplementationOnce(() => {
			throw new Error("QuotaExceededError");
		});
		await tick(INTERVAL_MS);
		stringify.mockRestore();
		expect(scene.reads).toHaveLength(0);
		await tick(INTERVAL_MS + 160_000);
		expect(scene.reads).toHaveLength(1);
	});

	test("設定で切るか、お気に入りが空なら読まない", async () => {
		const OFF = {live: false, virtual: true};
		const scene = createScene(LIVE, {}, {favorites: OFF, peer: OFF, peerRating: 1200});
		const tick = scene.openTab("tab");
		await tick(INTERVAL_MS);
		scene.settings = DEFAULTS;
		scene.favorites = [];
		await tick(INTERVAL_MS + 1000);
		expect(scene.reads).toHaveLength(0);
	});
});

describe("お気に入りの人とレートの相手の切り替え", () => {
	const boards = {
		official: [participant("alice", [4]), participant("bob", [4])],
		peers: Array.from({length: 10}, () => participant("user", [4])),
	};
	const PEER_KEY = "レート1200±100/abc350_a/3";

	/** 開始の4分後に、最初の読み取りの結果を知らせる。 */
	async function announcedIn(session: Session, settings: Partial<Settings>): Promise<string[]> {
		const scene = createScene(session, boards, {peerRating: 1200, ...settings});
		const tick = scene.openTab("tab");
		await tick(4 * MINUTE_MS);
		await tick(4 * MINUTE_MS + 1000);
		return scene.announced.flat();
	}

	for (const [session, off] of [[LIVE, {live: false, virtual: true}], [VIRTUAL, {live: true, virtual: false}]] as const) {
		test(`片方を OFF にしても、もう片方は知らせる（${session.kind}）`, async () => {
			expect(await announcedIn(session, {favorites: off})).toEqual([PEER_KEY]);
			localStorage.clear();
			expect(await announcedIn(session, {peer: off})).toEqual(["alice/abc350_a", "bob/abc350_a"]);
		});
	}

	test("人ごとに全員を OFF にしても、レートの相手は知らせる", async () => {
		expect(await announcedIn(LIVE, {muted: ["alice", "bob"]})).toEqual([PEER_KEY]);
	});

	test("コンテスト中にレートの相手を OFF にしても、ON に戻すと最初に選んだ登録者で続ける", async () => {
		const registered = (solved: number, count: number): readonly Participant[] => {
			return Array.from({length: count}, (_, index) => participant(`user${index}`, index < solved ? [1] : []));
		};
		const scene = createScene(LIVE, {peers: registered(0, 10)}, {peerRating: 1200});
		const tick = scene.openTab("tab");
		await tick(FIRST_READ_MS);
		scene.settings = {...scene.settings, peer: {live: false, virtual: true}};
		scene.boards = {peers: registered(8, 20)};
		await tick(SECOND_READ_MS);
		await tick(SECOND_READ_MS + 1000);
		expect(scene.announced).toEqual([]);
		scene.settings = {...scene.settings, peer: ON};
		await tick(SECOND_READ_MS + 2000);
		expect(scene.announced).toEqual([[PEER_KEY]]);
	});

	test("レートの相手を OFF にしたら、作ってある相手も知らせない", async () => {
		const scene = createScene(VIRTUAL, boards, {favorites: {live: true, virtual: false}, peerRating: 1200});
		const tick = scene.openTab("tab");
		await tick(0);
		scene.settings = {...scene.settings, peer: {live: true, virtual: false}};
		await tick(4 * MINUTE_MS);
		expect(scene.announced).toEqual([]);
		scene.settings = {...scene.settings, peer: ON};
		await tick(4 * MINUTE_MS + 1000);
		expect(scene.announced).toEqual([[PEER_KEY]]);
		expect(scene.reads).toHaveLength(1);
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

	test("両方に参加した人は本番を使い、順位表は1回ずつ読む", async () => {
		const scene = createScene(VIRTUAL, {official: [participant("alice", [5])], virtual: [participant("alice", [1]), participant("bob", [2])]});
		const tick = scene.openTab("tab");
		await tick(0);
		await tick(4 * MINUTE_MS);
		await tick(5 * MINUTE_MS);
		expect(scene.announced).toEqual([["bob/abc350_a"], ["alice/abc350_a"]]);
		expect(scene.reads).toEqual([
			{board: "official", names: ["alice", "bob"], peers: null},
			{board: "virtual", names: ["bob"], peers: null},
		]);
	});

	test("いまバーチャル参加をしている人がいる間は、バーチャルの順位表を読み直す", async () => {
		const scene = createScene(VIRTUAL, {});
		scene.ongoing = true;
		const tick = scene.openTab("tab");
		await tick(0);
		scene.boards = {virtual: [participant("bob", [1])]};
		await tick(INTERVAL_MS);
		await tick(INTERVAL_MS + 1000);
		expect(scene.announced).toEqual([["bob/abc350_a"]]);

		scene.ongoing = false;
		await tick(2 * INTERVAL_MS);
		await tick(3 * INTERVAL_MS);
		expect(scene.reads.map(({board}) => board)).toEqual(["official", "virtual", "virtual", "virtual"]);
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
		expect(scene.announced).toEqual([["レート1200±100/abc350_a/3"]]);
		expect(scene.reads).toHaveLength(1);
	});

	test("OFF にした段階は知らせず、過ぎてから ON に戻しても知らせない", async () => {
		const peers = Array.from({length: 12}, (_, index) => participant(`user${index}`, [index + 1]));
		const scene = createScene(VIRTUAL, {peers}, {peerRating: 1200, mutedStages: [1, 3]});
		scene.favorites = [];
		const tick = scene.openTab("tab");
		for (const minutes of [0, 3, 6]) await tick(minutes * MINUTE_MS);
		scene.settings = {...scene.settings, mutedStages: []};
		await tick(7 * MINUTE_MS);
		expect(scene.announced).toEqual([["レート1200±100/abc350_a/2"]]);
		await tick(9 * MINUTE_MS);
		expect(scene.announced.slice(1)).toEqual([["レート1200±100/abc350_a/3"]]);
	});

	test("レートの相手を作れなければ、1回だけ知らせる", async () => {
		const scene = createScene(VIRTUAL, {}, {peerRating: 3900});
		const tick = scene.openTab("tab");
		await tick(0);
		await tick(INTERVAL_MS);
		expect(scene.unavailable).toEqual([{rating: 3900, gap: 100, reason: "few"}]);
	});

	test("レートの付かないコンテストでは、レートの相手を作れない理由を分けて知らせる", async () => {
		for (const session of [VIRTUAL, LIVE]) {
			const scene = createScene(session, {}, {peerRating: 1200});
			scene.rated = false;
			await scene.openTab("tab")(INTERVAL_MS);
			// コンテスト中は、いまのレートで選べる
			expect(scene.unavailable).toMatchObject([{reason: session === LIVE ? "few" : "unrated"}]);
		}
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
		expect(scene.reads.map(({peers: selection}) => selection)).toEqual([
			{by: "formerRating", range: {rating: 1200, gap: 100}},
			{by: "formerRating", range: {rating: 1200, gap: 300}},
		]);
		expect(scene.announced).toEqual([["レート1200±300/abc350_a/3"]]);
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

describe("レートの近い人の AC の人数", () => {
	/** 1分から10分まで、1分ごとに1人が A を解く。 */
	const peers = Array.from({length: 10}, (_, index) => participant(`user${index}`, [index + 1]));

	test("バーチャル参加中は、自分の経過時間に合わせて増える", async () => {
		const scene = createScene(VIRTUAL, {peers}, {peerRating: 1200});
		const [tick, other] = [scene.openTab("tab"), scene.openTab("other")];
		expect([-1, 0].map(elapsedMs => tick.solvedAt(elapsedMs))).toEqual([null, "pending"]);
		await tick(0);
		expect([0, 1, 5, 20].map(minutes => tick.solvedAt(minutes * MINUTE_MS))).toEqual([0, 1, 5, 10]);
		// 読み取りをしないタブでも、同じ記録から数える
		expect(other.solvedAt(5 * MINUTE_MS)).toBe(5);
	});

	test("コンテスト中は、読んだ結果をすべて数える", async () => {
		const scene = createScene(LIVE, {peers: peers.map(({name}) => participant(name, []))}, {peerRating: 1200});
		const tick = scene.openTab("tab");
		await tick(FIRST_READ_MS);
		expect(tick.solvedAt(FIRST_READ_MS)).toBe(0);
		scene.boards = {peers: peers.map(({name}, index) => participant(name, index < 3 ? [1] : []))};
		await tick(SECOND_READ_MS);
		expect(tick.solvedAt(SECOND_READ_MS)).toBe(3);
	});

	test("レートの相手を OFF にすると出さず、範囲を変えると読み直すまで集計中にする", async () => {
		const scene = createScene(VIRTUAL, {peers}, {peerRating: 1200});
		const tick = scene.openTab("tab");
		await tick(0);
		const {settings} = scene;
		for (const [changes, expected] of [
			[{peer: {live: true, virtual: false}}, null],
			[{peerRating: null}, null],
			[{peerGap: 300}, "pending"],
		] as const) {
			scene.settings = {...settings, ...changes};
			expect(tick.solvedAt(5 * MINUTE_MS)).toBe(expected);
		}
	});

	test("参加者が足りずに相手を作れなければ出さない", async () => {
		const scene = createScene(VIRTUAL, {}, {peerRating: 3900});
		const tick = scene.openTab("tab");
		await tick(0);
		expect(tick.solvedAt(5 * MINUTE_MS)).toBeNull();
	});
});

describe("設定のレートが空欄のとき", () => {
	const peers = Array.from({length: 10}, (_, index) => participant(`user${index}`, [index + 1]));

	test("自分のレートの相手を作り、参加の間にレートが変わっても入れ替えない", async () => {
		const scene = createScene(LIVE, {peers});
		scene.favorites = [];
		scene.ownRating = 1200;
		const tick = scene.openTab("tab");
		await tick(FIRST_READ_MS);
		expect(scene.reads).toMatchObject([{peers: {by: "currentRating", range: {rating: 1200, gap: 100}}}]);

		scene.ownRating = 1250;
		await tick(SECOND_READ_MS);
		await scene.openTab("other")(SECOND_READ_MS + INTERVAL_MS);
		expect(scene.reads.slice(1)).toMatchObject([{peers: {by: "name"}}, {peers: {by: "name"}}]);
		expect(scene.announced).toEqual([["レート1200±100/abc350_a/3"]]);
	});

	test("次の参加では、新しいレートを使う", async () => {
		const scene = createScene(VIRTUAL, {peers});
		scene.ownRating = 1200;
		await scene.openTab("tab")(0);
		const next = createScene({...VIRTUAL, id: "abc350@next"}, {peers});
		next.ownRating = 1250;
		await next.openTab("tab")(0);
		expect(next.reads[0]).toMatchObject({peers: {range: {rating: 1250}}});
	});

	test("レートを入力すると、そのレートの相手に変える", async () => {
		const scene = createScene(VIRTUAL, {peers});
		scene.ownRating = 1200;
		const tick = scene.openTab("tab");
		await tick(0);
		scene.settings = {...scene.settings, peerRating: 1600};
		await tick(INTERVAL_MS);
		expect(scene.reads.filter(({board}) => board === "official")).toMatchObject([
			{peers: {range: {rating: 1200}}},
			{peers: {range: {rating: 1600}}},
		]);
	});

	test("自分にレートが無ければ、相手を作らず、お気に入りの人だけを知らせる", async () => {
		const scene = createScene(VIRTUAL, {peers, official: [participant("alice", [1])]});
		const tick = scene.openTab("tab");
		await tick(0);
		await tick(MINUTE_MS);
		expect(scene.reads[0]).toMatchObject({board: "official", peers: null});
		expect(scene.announced).toEqual([["alice/abc350_a"]]);
		expect(tick.solvedAt(MINUTE_MS)).toBeNull();
		expect(scene.unavailable).toEqual([]);
	});

	test("終わったコンテストでは、いまの自分のレートで数える", async () => {
		const scene = createScene(LIVE, {peers});
		const counter = scene.openResult();
		expect(await counter.update(START)).toBe(false);
		scene.ownRating = 1200;
		expect(await counter.update(START)).toBe(true);
		expect(counter.progress("abc350_a")).toEqual({rating: 1200, gap: 100, counted: {size: 10, solved: 10}});
	});
});

describe("終わったコンテスト", () => {
	const NOW = START + 1000 * MINUTE_MS;
	const peers = Array.from({length: 10}, (_, index) => participant(`user${index}`, index < 6 ? [index + 1] : []));
	const solvedIn = (counter: ResultCounter): number | "pending" | null => {
		const progress = counter.progress("abc350_a");
		return progress && (progress.counted?.solved ?? "pending");
	};

	test("本番の順位表を1回だけ読み、最終の人数を出す", async () => {
		const scene = createScene(LIVE, {peers}, {peerRating: 1200});
		const counter = scene.openResult();
		expect(solvedIn(counter)).toBe("pending");
		expect(await counter.update(NOW)).toBe(true);
		expect(counter.progress("abc350_a")).toEqual({rating: 1200, gap: 100, counted: {size: 10, solved: 6}});
		expect(counter.progress("abc350_b")?.counted?.solved).toBe(0);
		expect(await scene.openResult().update(NOW + 1000)).toBe(false);
		expect(scene.reads).toEqual([{board: "official", names: [], peers: {by: "formerRating", range: {rating: 1200, gap: 100}}}]);
	});

	test("範囲を変えると数え直し、元の範囲に戻すと前の結果を使う", async () => {
		const scene = createScene(LIVE, {peers}, {peerRating: 1200});
		const counter = scene.openResult();
		await counter.update(NOW);
		scene.settings = {...scene.settings, peerGap: 300};
		expect(solvedIn(counter)).toBe("pending");
		await counter.update(NOW);
		scene.settings = {...scene.settings, peerGap: 100};
		expect(await counter.update(NOW)).toBe(false);
		expect(solvedIn(counter)).toBe(6);
		expect(scene.reads).toHaveLength(2);
	});

	test("どちらかの場面で相手を作る設定なら数え、どちらも OFF なら読まない", async () => {
		const scene = createScene(LIVE, {peers}, {peerRating: 1200, peer: {live: false, virtual: false}});
		const counter = scene.openResult();
		expect([solvedIn(counter), await counter.update(NOW)]).toEqual([null, false]);
		expect(scene.reads).toHaveLength(0);
		scene.settings = {...scene.settings, peer: {live: false, virtual: true}};
		await counter.update(NOW);
		expect(solvedIn(counter)).toBe(6);
	});

	test("参加者が足りないコンテストは出さず、読み直しもしない", async () => {
		const scene = createScene(LIVE, {}, {peerRating: 3900});
		await scene.openResult().update(NOW);
		expect(solvedIn(scene.openResult())).toBeNull();
		expect(await scene.openResult().update(NOW)).toBe(false);
		expect(scene.unavailable).toEqual([]);
	});

	test("レートが確定する前の結果は、時間を空けて読み直す", async () => {
		const scene = createScene(LIVE, {peers}, {peerRating: 1200});
		scene.fixed = false;
		await scene.openResult().update(NOW);
		expect(await scene.openResult().update(NOW + 9 * MINUTE_MS)).toBe(false);
		scene.fixed = true;
		expect(await scene.openResult().update(NOW + 10 * MINUTE_MS)).toBe(true);
		expect(await scene.openResult().update(NOW + 1000 * MINUTE_MS)).toBe(false);
	});

	test("読めなければ出さず、同じページでは読み直さない", async () => {
		const scene = createScene(LIVE, {peers}, {peerRating: 1200});
		scene.failure = BUSY;
		const counter = scene.openResult();
		expect(await counter.update(NOW)).toBe(true);
		expect(solvedIn(counter)).toBeNull();
		expect(await counter.update(NOW)).toBe(false);
		expect(warn).toHaveBeenCalledTimes(1);
	});

	test("バーチャル参加で読んだ結果を、終わった後にも使う", async () => {
		const scene = createScene(VIRTUAL, {peers}, {peerRating: 1200});
		scene.favorites = [];
		await scene.openTab("tab")(0);
		const counter = scene.openResult();
		expect(solvedIn(counter)).toBe(6);
		expect(await counter.update(NOW)).toBe(false);
		expect(scene.reads).toHaveLength(1);
	});
});

describe("複数のタブ", () => {
	test("同時に開いたタブで1回だけ読み、担当が閉じた後は別のタブが通知と次の取得を引き継ぐ", async () => {
		const original = Object.getOwnPropertyDescriptor(navigator, "locks");
		const names: string[] = [];
		let tail: Promise<unknown> = Promise.resolve();
		const request = (name: string, _options: LockOptions, task: () => boolean) => {
			names.push(name);
			tail = tail.then(task);
			return tail;
		};
		Object.defineProperty(navigator, "locks", {value: {request}, configurable: true});
		try {
			const scene = createScene(LIVE, {official: [participant("alice", [1])]});
			const first = scene.openTab("first");
			const second = scene.openTab("second");
			await Promise.all([first(INTERVAL_MS, VISIBLE), second(INTERVAL_MS, VISIBLE)]);
			expect(names).toEqual(["atcoder-rival-ac-notifier:leases", "atcoder-rival-ac-notifier:leases"]);
			expect(scene.reads).toHaveLength(1);
			await second(INTERVAL_MS + 4999, VISIBLE);
			expect(scene.announced).toEqual([]);
			await second(INTERVAL_MS + 5000, VISIBLE);
			expect(scene.announced).toEqual([["alice/abc350_a"]]);
			await second(2 * INTERVAL_MS, VISIBLE);
			expect(scene.reads).toHaveLength(2);
			expect(scene.announced).toHaveLength(1);
		} finally {
			if (original) Object.defineProperty(navigator, "locks", original);
			else Reflect.deleteProperty(navigator, "locks");
		}
	});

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
		expect(holdLease("abc350", "first", 0, HIDDEN)).toBe(true);
		expect(holdLease("abc350", "second", 4999, HIDDEN)).toBe(false);
		expect(holdLease("abc350", "second", 5000, HIDDEN)).toBe(true);
		expect(holdLease("abc350", "first", 5001, HIDDEN)).toBe(false);
	});

	test("操作中のタブ、画面に出ているタブの順に、期限を待たずに担当になる", () => {
		holdLease("abc350", "hidden", 0, HIDDEN);
		expect(holdLease("abc350", "visible", 1, VISIBLE)).toBe(true);
		expect(holdLease("abc350", "hidden", 2, HIDDEN)).toBe(false);
		expect(holdLease("abc350", "other", 3, VISIBLE)).toBe(false);
		expect(holdLease("abc350", "focused", 4, FOCUSED)).toBe(true);
		expect(holdLease("abc350", "visible", 5, VISIBLE)).toBe(false);
	});

	test("担当のタブが隠れたら、画面に出ているタブが引き継ぐ", () => {
		holdLease("abc350", "first", 0, FOCUSED);
		holdLease("abc350", "first", 1, HIDDEN);
		expect(holdLease("abc350", "second", 2, VISIBLE)).toBe(true);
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
