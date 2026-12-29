import {withTabLock} from "@cp-tools/shared/tab-lock";
import {countSolved, createPeerGroup, latestStages, type PeerGroup, peerSolves, preferOfficial, type Solve, solveKey, solvesOf, solvesUntil} from "./rivals";
import type {ContestPeriod} from "./site";
import {type Participant, type PeerRange, type PeerSelection, type readStandings, StandingsError, type StandingsSlice, type Task, type UnreadableReason} from "./standings";
import {Records, type Settings} from "./storage";

/** 通知を出す1回の参加。本番の時間中か、自分のバーチャル参加中。 */
export type Session = ContestPeriod & {
	/** 通知済みの AC を分けて記憶するための ID。同じコンテストにバーチャル参加し直すと、別の ID になる。 */
	readonly id: string;
	readonly kind: "live" | "virtual";
	readonly contestId: string;
};

/** 読み取った相手の結果。ページを移っても、順位表を読み直さずに続けるために記憶する。 */
type Timeline = {
	readonly tasks: readonly Task[];
	/** 本番の結果。 */
	readonly official: readonly Participant[];
	/** バーチャル参加の結果。 */
	readonly virtual: readonly Participant[];
	/** バーチャルの順位表を読む必要がある。まだ読んでいないか、前に読んだときに参加中の人がいた。 */
	readonly virtualPending: boolean;
	/** レートの近い人たち。相手を作らないか、参加者が少なければ null。 */
	readonly peers: PeerGroup | null;
	/** コンテスト中に、peers に選んだ登録者。次に読むときも同じ人を選ぶ。 */
	readonly peerNames: readonly string[];
	/** 読み取りに使った条件。変わったら読み直す。 */
	readonly names: readonly string[];
	readonly peerRange: PeerRange | null;
};

type SessionState = {
	/** 次に順位表を読んでよい時刻。 */
	readonly nextReadAt: number;
	/** 通知済みの AC のキー。 */
	readonly seen: readonly string[];
	readonly timeline: Timeline | null;
	/** 続けて読めなかった回数。 */
	readonly failures: number;
	/** 最後に読めなかった理由。 */
	readonly failureReason?: UnreadableReason;
	/** 読めないことを知らせた。読めるようになったら戻す。 */
	readonly failureShown: boolean;
	/** コンテストの終了の後の、最後の読み取りが済んだ。 */
	readonly finished: boolean;
	/** この参加で使う自分のレート。設定のレートが空欄のときに、最初に順位表を読んだ時点の値を残す。 */
	readonly ownRating?: number;
};

/** 終わったコンテストの、レートの近い人の結果。 */
type ContestResult = {
	/** 人数と、問題の ID ごとの AC した人数。参加者が少ないか、当時のレートが分からなければ null。 */
	readonly counts: {readonly size: number; readonly solved: Readonly<Record<string, number>>} | null;
	/** レートが確定する前に読んだ結果は、この時刻を過ぎたら読み直す。確定していれば null。 */
	readonly rereadAt: number | null;
};

/** 1つの問題を、レートの近い人のうち何人が AC したか。 */
export type PeerProgress = PeerRange & {
	/** まだ順位表を読んでいなければ null。 */
	readonly counted: {readonly size: number; readonly solved: number} | null;
};

/** 利用者がこのタブを見ているか。 */
export type Attention = {
	/** このタブを操作している。 */
	readonly focused: boolean;
	/** 操作していなくても、タブが画面に出ている。 */
	readonly visible: boolean;
};

export type WatcherOptions = {
	readonly session: Session;
	/** このタブを見分けるための、重ならない文字列。 */
	readonly tab: string;
	readonly read: typeof readStandings;
	/** いまの設定とお気に入り。変更をすぐに反映するため、毎回読む。 */
	readonly settings: () => Settings;
	readonly favorites: () => readonly string[];
	/** 自分のいまのレート。分からなければ null。 */
	readonly ownRating: () => number | null;
	/** 相手の AC を知らせる。 */
	readonly onSolved: (solves: readonly Solve[]) => void;
	/** レートの相手を作れなかったことを知らせる。few は参加者が少ない、unrated はレートの付かないコンテスト。 */
	readonly onPeerUnavailable: (range: PeerRange, reason: "few" | "unrated") => void;
	/** 順位表を読めない状態が続いていることを、最後の理由と一緒に知らせる。 */
	readonly onUnreadable: (reason: UnreadableReason) => void;
};

const DAY_MS = 24 * 60 * 60 * 1000;
/** ヒューリスティックは、1つの問題に得点を重ねるので、AC の通知に意味がない。 */
const HEURISTIC_PATTERN = /^ahc\d|heuristic/;

/** 順位表を読む間隔。サイトの順位表の自動更新と同じにし、時刻をばらけさせる。 */
const MIN_INTERVAL_MS = 80_000;
const MAX_INTERVAL_MS = 100_000;
/** コンテストの開始から、登録者を読むまでの時間の上限。全員が同時に読まないよう、時刻をばらけさせる。 */
const OPENING_MS = 10_000;
/** 早く解かれる A 問題をすぐに知らせるため、2回目だけは間隔を縮めて、開始からこの時間に読む。 */
const MIN_SECOND_READ_MS = 55_000;
const MAX_SECOND_READ_MS = 70_000;
/** 最初の読み取りがこれより遅ければ、2回目の間隔を縮めない。 */
const OPENING_LIMIT_MS = 30_000;
const MAX_BACKOFF_MS = 10 * 60 * 1000;
/** 続けてこの回数だけ読めなければ、画面に知らせる。一時的な失敗では知らせない。 */
const UNREADABLE_FAILURES = 3;
/** コンテストの終了から、最後の AC の判定が出そろうまで待つ時間。 */
const FINAL_READ_DELAY_MS = 30_000;
/** コンテスト中の通知を、終了の後に打ち切るまでの時間。 */
const LIVE_GRACE_MS = 5 * 60 * 1000;
/** 終わったコンテストの結果を、レートが確定するまでに読み直す間隔。 */
const PROVISIONAL_MS = 10 * 60 * 1000;
/** 担当のタブが閉じたとき、別のタブが引き継ぐまでの時間。 */
const LEASE_MS = 5000;

const INITIAL_STATE: SessionState = {nextReadAt: 0, seen: [], timeline: null, failures: 0, failureShown: false, finished: false};
// 形を変えるときは名前に番号を付け、以前のバージョンの値を読まないようにする
const sessions = new Records<SessionState>("sessions:2", 2 * DAY_MS);
const results = new Records<ContestResult>("results", 30 * DAY_MS);
const leases = new Records<{readonly tab: string; readonly until: number; readonly visible: boolean}>("leases", DAY_MS);

/** AC の時刻を比べる意味があるコンテストか。常設や長期のコンテストは対象にしない。 */
export function isSupported(contestId: string, {startMs, endMs}: ContestPeriod): boolean {
	return !HEURISTIC_PATTERN.test(contestId) && endMs - startMs <= DAY_MS;
}

/** 今のページで通知を出す参加。対象外のコンテストと、本番もバーチャル参加も終わったコンテストでは null。 */
export function findSession(contestId: string, period: ContestPeriod, now: number, virtualStartMs: number | null): Session | null {
	if (!isSupported(contestId, period)) return null;
	const durationMs = period.endMs - period.startMs;
	if (now < period.endMs) return {...period, id: contestId, kind: "live", contestId};
	if (virtualStartMs === null || now >= virtualStartMs + durationMs) return null;
	return {
		id: `${contestId}@${virtualStartMs}`,
		kind: "virtual",
		contestId,
		startMs: virtualStartMs,
		endMs: virtualStartMs + durationMs,
	};
}

/**
 * 順位表を読んで通知するタブを、参加ごとに1つに決める。このタブが担当なら true を返す。
 * 操作中のタブを優先し、無ければ画面に出ているタブが担当する。通知を見ている画面に出すため。
 */
export function holdLease(id: string, tab: string, now: number, {focused, visible}: Attention): boolean {
	const lease = leases.get(id);
	const mine = lease?.tab === tab;
	const preferred = focused || (visible && !lease?.visible);
	if (lease && !mine && !preferred && now < lease.until) return false;
	// 毎秒は書き込まず、期限が近づいたときと、画面に出ているかが変わったときだけ書く
	if (!lease || !mine || lease.visible !== visible || lease.until - now < LEASE_MS / 2) {
		leases.set(id, {tab, until: now + LEASE_MS, visible}, now);
	}
	return true;
}

/** この場面でレートの相手を作る範囲。設定のレートが空欄なら、自分のレートを使う。作らないなら null。 */
function peerRangeOf({peer, peerRating, peerGap}: Settings, kind: Session["kind"], ownRating: number | null): PeerRange | null {
	const rating = peerRating ?? ownRating;
	return peer[kind] && rating !== null ? {rating, gap: peerGap} : null;
}

function isSameRange(a: PeerRange | null, b: PeerRange | null): boolean {
	return a?.rating === b?.rating && a?.gap === b?.gap;
}

/** レートの相手のもとにする参加者の選び方。chosen は、前に選んだ人。 */
function selectPeers(kind: Session["kind"], range: PeerRange, chosen: readonly string[] | null): PeerSelection {
	if (chosen) return {by: "name", names: chosen};
	return {by: kind === "live" ? "currentRating" : "formerRating", range};
}

/** 結果はレートの範囲ごとに記憶する。範囲を戻したときに読み直さないようにするため。 */
function resultIdOf(contestId: string, {rating, gap}: PeerRange): string {
	return `${contestId}/${rating}/${gap}`;
}

/** 終わったコンテストの順位表から数えた人数を記憶する。 */
function saveResult(contestId: string, range: PeerRange, {tasks, peers, rated, fixed}: StandingsSlice, now: number): void {
	const group = createPeerGroup(peers, tasks);
	results.set(resultIdOf(contestId, range), {
		counts: group && {size: group.size, solved: Object.fromEntries(tasks.map(({id}) => [id, countSolved(group, id, Infinity)]))},
		rereadAt: rated && !fixed ? now + PROVISIONAL_MS : null,
	}, now);
}

function randomBetween(min: number, max: number): number {
	return min + Math.random() * (max - min);
}

/** 1回の参加について、順位表を読み、相手の AC の時刻になったら知らせる。 */
export class RivalWatcher {
	private readonly options: WatcherOptions;
	private readonly firstReadAt: number;
	private reading = false;

	constructor(options: WatcherOptions) {
		this.options = options;
		const {kind, startMs} = options.session;
		this.firstReadAt = kind === "live" ? startMs + randomBetween(0, OPENING_MS) : startMs;
	}

	/** 1秒ごとに呼ぶ。この参加の通知が終わったら false を返す。 */
	tick(current: () => {now: number; attention: Attention}): Promise<boolean> {
		// 全参加で1つの記録を読み書きする。次回の読み取りを予約したら、通信の完了を待たずに解放する。
		return withTabLock("atcoder-rival-ac-notifier:leases", () => {
			const {now, attention} = current();
			return this.check(now, attention);
		});
	}

	private check(now: number, attention: Attention): boolean {
		const {session, tab, onUnreadable} = this.options;
		if (now < session.startMs) return true;
		if (now >= session.endMs + LIVE_GRACE_MS) return false;

		const settings = this.options.settings();
		const enabled = settings.favorites[session.kind] || settings.peer[session.kind];
		if (!enabled || !holdLease(session.id, tab, now, attention)) return true;
		// 隠れたタブの通知は読まれないまま消えるので、デスクトップ通知を出さないなら、タブに戻るまで待つ
		if (attention.visible || settings.desktop) this.announce(now, settings);
		const {nextReadAt, failures, failureReason = "unexpected", failureShown, finished} = this.state();
		if (attention.visible && failures >= UNREADABLE_FAILURES && !failureShown) {
			this.save(now, {failureShown: true});
			onUnreadable(failureReason);
		}
		// バーチャル参加の間の AC は、終了の時刻までにすべて知らせ終わる
		if (finished || (session.kind === "virtual" && now >= session.endMs)) return false;
		if (!this.reading && now >= Math.max(this.firstReadAt, nextReadAt)) void this.update(now, settings);
		return true;
	}

	/** レートの近い人の、いまの AC の人数。相手を作らない設定か、作れなかったか、開始前なら null。担当でないタブでも使える。 */
	progress(taskId: string, now: number): PeerProgress | null {
		const {session, settings} = this.options;
		const state = this.state();
		const range = this.peerRange(settings(), state);
		if (!range || now < session.startMs) return null;
		const {timeline} = state;
		if (!timeline || !isSameRange(timeline.peerRange, range)) return {...range, counted: null};
		const {peers} = timeline;
		return peers && {...range, counted: {size: peers.size, solved: countSolved(peers, taskId, this.elapsedMs(now))}};
	}

	/** 知らせてよい AC の時刻の上限。コンテスト中は、読んだ結果をすべて知らせる。 */
	private elapsedMs(now: number): number {
		const {kind, startMs} = this.options.session;
		return kind === "live" ? Infinity : now - startMs;
	}

	private state(): SessionState {
		return sessions.get(this.options.session.id) ?? INITIAL_STATE;
	}

	/** この場面で通知するお気に入りの人。人ごとに OFF にした人も含む。 */
	private favorites(settings: Settings): readonly string[] {
		const {session, favorites} = this.options;
		return settings.favorites[session.kind] ? favorites() : [];
	}

	/** この参加でレートの相手を作る範囲。参加の間に自分のレートが変わっても、相手が入れ替わらないように、最初の値を使う。 */
	private peerRange(settings: Settings, state: SessionState): PeerRange | null {
		const {session, ownRating} = this.options;
		return peerRangeOf(settings, session.kind, state.ownRating ?? ownRating());
	}

	private save(now: number, changes: Partial<SessionState>): void {
		sessions.set(this.options.session.id, {...this.state(), ...changes}, now);
	}

	private announce(now: number, settings: Settings): void {
		const {onSolved} = this.options;
		const state = this.state();
		const {timeline, seen} = state;
		if (!timeline) return;
		const {tasks, peers, peerRange} = timeline;
		const enabled = new Set(this.favorites(settings).filter(name => !settings.muted.includes(name)));
		const rivals = preferOfficial(timeline.official, timeline.virtual).filter(({name}) => enabled.has(name));
		const peerEnabled = isSameRange(peerRange, this.peerRange(settings, state));
		const solves = [...solvesOf(rivals, tasks), ...(peers && peerRange && peerEnabled ? peerSolves(peerRange, peers, tasks) : [])];
		const known = new Set(seen);
		const fresh = solvesUntil(this.elapsedMs(now), solves).filter(solve => !known.has(solveKey(solve)));
		if (fresh.length === 0) return;
		// 通知しない段階も記憶し、後で ON に戻したときに、過ぎた段階を知らせないようにする
		this.save(now, {seen: [...seen, ...fresh.map(solveKey)]});
		const shown = latestStages(fresh.filter(({stage}) => !stage || !settings.mutedStages.includes(stage)));
		if (shown.length > 0) onSolved(shown);
	}

	/** コンテストが始まったばかりで、登録者を読む時間か。 */
	private isOpening(now: number): boolean {
		const {kind, startMs} = this.options.session;
		return kind === "live" && now < startMs + OPENING_LIMIT_MS;
	}

	/** 順位表を読んで記憶する。 */
	private async update(now: number, settings: Settings): Promise<void> {
		const {session} = this.options;
		const names = this.favorites(settings);
		const peerRange = this.peerRange(settings, this.state());
		if (names.length === 0 && !peerRange) return;
		this.reading = true;
		const opening = this.isOpening(now);
		try {
			// 読んでいる間に別のタブが担当になっても、重ねて読まないように、先に次の時刻を決める
			this.save(now, {
				nextReadAt: opening
					? session.startMs + randomBetween(MIN_SECOND_READ_MS, MAX_SECOND_READ_MS)
					: now + randomBetween(MIN_INTERVAL_MS, MAX_INTERVAL_MS),
				...(peerRange && settings.peerRating === null ? {ownRating: peerRange.rating} : {}),
			});
			if (session.kind === "live") await this.readOfficial(names, peerRange, now);
			else await this.readBoth(names, peerRange, now);
			// 最後の読み取りの結果は、次の tick で知らせてから止まる
			const finished = session.kind === "live" && now >= session.endMs + FINAL_READ_DELAY_MS;
			this.save(now, {failures: 0, failureShown: false, finished});
		} catch (error) {
			console.warn("[AtCoder Rival AC Notifier]", error);
			// 開始の直後は混み合うので、失敗に数えず、2回目の時刻に読む
			if (opening) return;
			const failures = this.state().failures + 1;
			const failureReason = error instanceof StandingsError ? error.reason : "unexpected";
			this.save(now, {failures, failureReason, nextReadAt: now + Math.min(MIN_INTERVAL_MS * 2 ** failures, MAX_BACKOFF_MS)});
		} finally {
			this.reading = false;
		}
	}

	/**
	 * 本番の順位表を読む。
	 * コンテスト中のレートの相手は、最初に選んだ登録者から作り続ける。途中で登録した人が増えて、段階に届く人数が変わらないようにするため。
	 */
	private async readOfficial(names: readonly string[], peerRange: PeerRange | null, now: number): Promise<Timeline> {
		const {session: {kind, contestId}, read, onPeerUnavailable} = this.options;
		const stored = this.state().timeline;
		const live = kind === "live";
		// レートの相手を OFF にしている間も読み続け、ON に戻したときに同じ相手を使う
		const range = peerRange ?? stored?.peerRange ?? null;
		const chosen = live && stored && isSameRange(stored.peerRange, range) ? stored.peerNames : null;
		const slice = await read(contestId, "official", {names, peers: range && selectPeers(kind, range, chosen)});
		const {tasks, people, peers, rated} = slice;
		// バーチャル参加が終わった後に、読み直さずに済ませる
		if (range && !live) saveResult(contestId, range, slice, now);
		const group = createPeerGroup(peers, tasks);
		if (peerRange && !group && !chosen) onPeerUnavailable(peerRange, live || rated ? "few" : "unrated");
		const timeline = {
			tasks,
			official: people,
			virtual: stored?.virtual ?? [],
			virtualPending: !live,
			peers: group,
			peerNames: live ? chosen ?? peers.map(({name}) => name) : [],
			names,
			peerRange: range,
		};
		this.save(now, {timeline});
		return timeline;
	}

	/**
	 * 本番とバーチャルの両方の順位表を読む。
	 * どちらの結果ももう変わらないので、1回だけ読む。いまバーチャル参加をしている人がいる間だけ、AC が増えるのでバーチャルを読み直す。
	 * 本番に参加した人は本番の結果を使うので、全員が参加していればバーチャルは読まない。
	 */
	private async readBoth(names: readonly string[], peerRange: PeerRange | null, now: number): Promise<void> {
		const {session, read} = this.options;
		const stored = this.state().timeline;
		const reusable = stored && (!peerRange || isSameRange(stored.peerRange, peerRange)) && names.every(name => stored.names.includes(name));
		const timeline = reusable ? stored : await this.readOfficial(names, peerRange, now);
		if (!timeline.virtualPending) return;
		const entered = new Set(timeline.official.filter(({submitted}) => submitted).map(({name}) => name));
		const others = names.filter(name => !entered.has(name));
		if (others.length === 0) return;
		const {people, ongoing} = await read(session.contestId, "virtual", {names: others, peers: null});
		this.save(now, {timeline: {...timeline, virtual: people, virtualPending: ongoing}});
	}
}

/** 終わったコンテストの結果から、レートの近い人の AC の人数を調べる。結果はもう変わらないので、1つのコンテストを1回だけ読む。 */
export class ResultCounter {
	private readonly options: Pick<WatcherOptions, "read" | "settings" | "ownRating"> & {readonly contestId: string};
	/** 読んでいる途中の結果の ID。 */
	private readonly reading = new Set<string>();
	private failed = false;

	constructor(options: ResultCounter["options"]) {
		this.options = options;
	}

	/** 最終の AC の人数。どの場面でも相手を作らない設定か、相手を作れないか、順位表を読めなければ null。 */
	progress(taskId: string): PeerProgress | null {
		const range = this.range();
		if (!range) return null;
		const result = results.get(resultIdOf(this.options.contestId, range));
		if (!result) return this.failed ? null : {...range, counted: null};
		return result.counts && {...range, counted: {size: result.counts.size, solved: result.counts.solved[taskId] ?? 0}};
	}

	/** 必要なら順位表を読む。progress の値が変わったら true を返す。 */
	async update(now: number): Promise<boolean> {
		const {contestId, read} = this.options;
		const range = this.range();
		if (!range || this.failed) return false;
		const id = resultIdOf(contestId, range);
		const result = results.get(id);
		if (this.reading.has(id) || (result && (result.rereadAt === null || now < result.rereadAt))) return false;
		this.reading.add(id);
		try {
			saveResult(contestId, range, await read(contestId, "official", {names: [], peers: {by: "formerRating", range}}), now);
		} catch (error) {
			// 問題のページを開くたびに出ると邪魔なので、画面には知らせない
			console.warn("[AtCoder Rival AC Notifier]", error);
			this.failed = true;
		} finally {
			this.reading.delete(id);
		}
		return true;
	}

	/** 終わったコンテストだけの切り替えは無いので、どちらかの場面で相手を作るなら数える。 */
	private range(): PeerRange | null {
		const settings = this.options.settings();
		const ownRating = this.options.ownRating();
		return peerRangeOf(settings, "live", ownRating) ?? peerRangeOf(settings, "virtual", ownRating);
	}
}
