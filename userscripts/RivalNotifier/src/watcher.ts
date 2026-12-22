import {createPeer, preferOfficial, type Solve, solveKey, solvesUntil} from "./rivals";
import type {ContestPeriod} from "./site";
import type {Participant, PeerRange, readStandings, Task} from "./standings";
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
	/** レートで作った相手。作らないか、参加者が少なければ null。 */
	readonly peer: Participant | null;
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
	/** コンテストの終了の後の、最後の読み取りが済んだ。 */
	readonly finished: boolean;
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
	/** 相手の AC を知らせる。 */
	readonly onSolved: (solves: readonly Solve[]) => void;
	/** 参加者が少なく、指定したレートの相手を作れなかったことを知らせる。 */
	readonly onPeerUnavailable: (range: PeerRange) => void;
};

const DAY_MS = 24 * 60 * 60 * 1000;
/** ヒューリスティックは、1つの問題に得点を重ねるので、AC の通知に意味がない。 */
const HEURISTIC_PATTERN = /^ahc\d|heuristic/;

/** 順位表を読む間隔。サイトの順位表の自動更新と同じにし、時刻をばらけさせる。 */
const MIN_INTERVAL_MS = 80_000;
const MAX_INTERVAL_MS = 100_000;
const MAX_BACKOFF_MS = 10 * 60 * 1000;
/** コンテストの終了から、最後の AC の判定が出そろうまで待つ時間。 */
const FINAL_READ_DELAY_MS = 30_000;
/** コンテスト中の通知を、終了の後に打ち切るまでの時間。 */
const LIVE_GRACE_MS = 5 * 60 * 1000;
/** 担当のタブが閉じたとき、別のタブが引き継ぐまでの時間。 */
const LEASE_MS = 5000;

const INITIAL_STATE: SessionState = {nextReadAt: 0, seen: [], timeline: null, finished: false};
// 形を変えるときは名前の番号も変え、以前のバージョンの値を読まないようにする
const sessions = new Records<SessionState>("sessions:1", 2 * DAY_MS);
const leases = new Records<{readonly tab: string; readonly until: number}>("leases", DAY_MS);

/** 今のページで通知を出す参加。対象外のコンテストと、本番もバーチャル参加も終わったコンテストでは null。 */
export function findSession(contestId: string, period: ContestPeriod, now: number, virtualStartMs: number | null): Session | null {
	const durationMs = period.endMs - period.startMs;
	// 常設や長期のコンテストは対象にしない
	if (HEURISTIC_PATTERN.test(contestId) || durationMs > DAY_MS) return null;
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
 * 操作中のタブがあれば、そのタブが担当する。通知を見ている画面に出すため。
 */
export function holdLease(id: string, tab: string, now: number, focused: boolean): boolean {
	const lease = leases.get(id);
	const mine = lease?.tab === tab;
	if (lease && !mine && !focused && now < lease.until) return false;
	// 毎秒は書き込まず、期限が近づいたときだけ延ばす
	if (!lease || !mine || lease.until - now < LEASE_MS / 2) leases.set(id, {tab, until: now + LEASE_MS}, now);
	return true;
}

function peerRangeOf({peerRating, peerGap}: Settings): PeerRange | null {
	return peerRating === null ? null : {rating: peerRating, gap: peerGap};
}

function isSameRange(a: PeerRange | null, b: PeerRange | null): boolean {
	return a?.rating === b?.rating && a?.gap === b?.gap;
}

function randomInterval(): number {
	return MIN_INTERVAL_MS + Math.random() * (MAX_INTERVAL_MS - MIN_INTERVAL_MS);
}

/** 1回の参加について、順位表を読み、相手の AC の時刻になったら知らせる。 */
export class RivalWatcher {
	private readonly options: WatcherOptions;
	private readonly firstReadAt: number;
	private reading = false;
	private failures = 0;

	constructor(options: WatcherOptions) {
		this.options = options;
		const {kind, startMs} = options.session;
		// コンテストの開始直後は混み合い、AC もまだ無いので、間隔の分だけ待ってから読む
		this.firstReadAt = kind === "live" ? startMs + randomInterval() : startMs;
	}

	/** 1秒ごとに呼ぶ。この参加の通知が終わったら false を返す。 */
	tick(now: number, {focused, visible}: Attention): boolean {
		const {session, tab} = this.options;
		if (now < session.startMs) return true;
		if (now >= session.endMs + LIVE_GRACE_MS) return false;

		const settings = this.options.settings();
		if (!settings[session.kind] || !holdLease(session.id, tab, now, focused)) return true;
		// 隠れたタブの通知は読まれないまま消えるので、デスクトップ通知を出さないなら、タブに戻るまで待つ
		if (visible || settings.desktop) this.announce(now, settings);
		const {nextReadAt, finished} = this.state();
		// バーチャル参加の間の AC は、終了の時刻までにすべて知らせ終わる
		if (finished || (session.kind === "virtual" && now >= session.endMs)) return false;
		if (!this.reading && now >= Math.max(this.firstReadAt, nextReadAt)) void this.update(now, settings);
		return true;
	}

	private state(): SessionState {
		return sessions.get(this.options.session.id) ?? INITIAL_STATE;
	}

	private save(now: number, changes: Partial<SessionState>): void {
		sessions.set(this.options.session.id, {...this.state(), ...changes}, now);
	}

	private announce(now: number, settings: Settings): void {
		const {session, favorites, onSolved} = this.options;
		const {timeline, seen} = this.state();
		if (!timeline) return;
		const enabled = new Set(favorites().filter(name => !settings.muted.includes(name)));
		const rivals = preferOfficial(timeline.official, timeline.virtual).filter(({name}) => enabled.has(name));
		const peers = timeline.peer && isSameRange(timeline.peerRange, peerRangeOf(settings)) ? [timeline.peer] : [];
		const elapsedMs = session.kind === "live" ? Infinity : now - session.startMs;
		const known = new Set(seen);
		const fresh = solvesUntil(elapsedMs, [...rivals, ...peers], timeline.tasks).filter(solve => !known.has(solveKey(solve)));
		if (fresh.length === 0) return;
		this.save(now, {seen: [...seen, ...fresh.map(solveKey)]});
		onSolved(fresh);
	}

	/** 順位表を読んで記憶する。 */
	private async update(now: number, settings: Settings): Promise<void> {
		const {session, favorites} = this.options;
		const names = favorites();
		const peerRange = session.kind === "virtual" ? peerRangeOf(settings) : null;
		if (names.length === 0 && !peerRange) return;
		this.reading = true;
		// 読んでいる間に別のタブが担当になっても、重ねて読まないように、先に次の時刻を決める
		this.save(now, {nextReadAt: now + randomInterval()});
		try {
			if (session.kind === "live") await this.readOfficial(names, null, now);
			else await this.readBoth(names, peerRange, now);
			this.failures = 0;
			// 最後の読み取りの結果は、次の tick で知らせてから止まる
			if (session.kind === "live" && now >= session.endMs + FINAL_READ_DELAY_MS) this.save(now, {finished: true});
		} catch (error) {
			// あとで読み直すので、画面には出さない
			this.failures++;
			this.save(now, {nextReadAt: now + Math.min(MIN_INTERVAL_MS * 2 ** this.failures, MAX_BACKOFF_MS)});
			console.warn("[AtCoder Rival Notifier]", error);
		} finally {
			this.reading = false;
		}
	}

	/** 本番の順位表を読む。 */
	private async readOfficial(names: readonly string[], peerRange: PeerRange | null, now: number): Promise<Timeline> {
		const {session, read, onPeerUnavailable} = this.options;
		const {tasks, people, peers} = await read(session.contestId, "official", {names, peerRange});
		const peer = peerRange && createPeer(peerRange.rating, peers, tasks);
		if (peerRange && !peer) onPeerUnavailable(peerRange);
		const timeline = {tasks, official: people, virtual: this.state().timeline?.virtual ?? [], peer, names, peerRange};
		this.save(now, {timeline});
		return timeline;
	}

	/**
	 * 本番とバーチャルの両方の順位表を読む。
	 * 本番の結果はもう変わらないので1回だけ読む。バーチャルは、いま同時に参加している人の AC が増えるので毎回読む。
	 * 本番に参加した人は本番の結果を使うので、全員が参加していればバーチャルは読まない。
	 */
	private async readBoth(names: readonly string[], peerRange: PeerRange | null, now: number): Promise<void> {
		const {session, read} = this.options;
		const stored = this.state().timeline;
		const reusable = stored && isSameRange(stored.peerRange, peerRange) && names.every(name => stored.names.includes(name));
		const timeline = reusable ? stored : await this.readOfficial(names, peerRange, now);
		const entered = new Set(timeline.official.filter(({submitted}) => submitted).map(({name}) => name));
		const others = names.filter(name => !entered.has(name));
		if (others.length === 0) return;
		const {people} = await read(session.contestId, "virtual", {names: others, peerRange: null});
		this.save(now, {timeline: {...timeline, virtual: people}});
	}
}
