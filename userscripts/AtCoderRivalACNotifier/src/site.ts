import {readJson, Records} from "./storage";

export type ContestPeriod = {
	readonly startMs: number;
	readonly endMs: number;
};

/** コンテストのページのスクリプトが持つ値。使う範囲だけを宣言する。 */
type PageGlobals = {
	userScreenName?: string;
	startTime?: {valueOf(): number};
	endTime?: {valueOf(): number};
	getServerTime?: () => {valueOf(): number};
};

type VirtualStart = {
	/** 開始時刻。登録していないか、まだ読んでいなければ null。 */
	readonly startMs: number | null;
	/** 登録か取り消しのボタンを押した後、まだ参加のページを読んでいない。 */
	readonly stale: boolean;
};

type OwnRating = {
	/** レートの付くコンテストに参加したことがなければ null。 */
	readonly rating: number | null;
	readonly readAt: number;
};

const HOUR_MS = 60 * 60 * 1000;
/** 開始時刻を予約して登録できるので、余裕を持って残す。 */
const RECORD_LIFETIME_MS = 30 * 24 * HOUR_MS;
/** 自分のレートを読み直すまでの時間。同じ日に2つのコンテストがあっても、2つ目では新しいレートを使える長さにする。 */
const OWN_RATING_FRESH_MS = 6 * HOUR_MS;
/** 応答が無いときに、自分のレートを待たずに通知を始めるまでの時間。 */
const OWN_RATING_TIMEOUT_MS = 5000;

const virtualStarts = new Records<VirtualStart>("virtual-starts", RECORD_LIFETIME_MS);
const ownRatings = new Records<OwnRating>("own-rating", RECORD_LIFETIME_MS);

function pageGlobals(): PageGlobals {
	return unsafeWindow as PageGlobals;
}

/** ログイン中のユーザー名。ログインしていなければ空文字列。 */
export function currentUser(): string {
	return pageGlobals().userScreenName ?? "";
}

/** サーバーの時計に合わせた現在時刻。 */
export function serverNow(): number {
	return pageGlobals().getServerTime?.().valueOf() ?? Date.now();
}

/** コンテストのページなら、本番の開催期間を返す。 */
export function contestPeriod(): ContestPeriod | null {
	const {startTime, endTime} = pageGlobals();
	return startTime && endTime ? {startMs: startTime.valueOf(), endMs: endTime.valueOf()} : null;
}

/** コンテストのページなら、その ID を返す。 */
export function contestIdOf(pathname: string): string | null {
	const id = /^\/contests\/([^/?#]+)/.exec(pathname)?.[1];
	return id === undefined || id === "archive" ? null : id;
}

/** 問題の一覧のページ。後ろに `/` と問題の ID を付けると、問題のページになる。 */
export function tasksUrlOf(contestId: string): string {
	return `https://atcoder.jp/contests/${contestId}/tasks`;
}

/** 問題のページなら、その問題の ID を返す。 */
export function taskIdOf(pathname: string): string | null {
	return /^\/contests\/[^/]+\/tasks\/([^/]+)\/?$/.exec(pathname)?.[1] ?? null;
}

/** AtCoder のお気に入り。自分は除く。 */
export function readFavorites(): readonly string[] {
	const names = readJson("fav");
	return Array.isArray(names) ? names.filter(name => typeof name === "string" && name !== currentUser()) : [];
}

/** 最後に読んだ自分のレート。まだ読んでいないか、レートが無ければ null。 */
export function readOwnRating(): number | null {
	return ownRatings.get(currentUser())?.rating ?? null;
}

/** 自分のレートを、公開されている成績の履歴から調べて記録する。読んだばかりなら何もしない。 */
export async function updateOwnRating(): Promise<void> {
	const user = currentUser();
	const now = serverNow();
	const saved = ownRatings.get(user);
	if (user === "" || (saved && now - saved.readAt < OWN_RATING_FRESH_MS)) return;
	const url = `https://atcoder.jp/users/${user}/history/json`;
	try {
		const response = await fetch(url, {signal: AbortSignal.timeout(OWN_RATING_TIMEOUT_MS)});
		if (!response.ok) throw new Error(`Failed to read ${url}: HTTP ${response.status}`);
		const history = await response.json() as ReadonlyArray<{readonly IsRated: boolean; readonly NewRating: number}>;
		ownRatings.set(user, {rating: history.findLast(({IsRated}) => IsRated)?.NewRating ?? null, readAt: now}, now);
	} catch (error) {
		// 前に読んだレートがあれば使い続け、次に開いたページで読み直す
		console.warn("[AtCoder Rival AC Notifier]", error);
	}
}

/** 参加のページに表示された開始時刻を読む。登録していなければ null。 */
function parseVirtualStart(page: Document): number | null {
	const startMs = Date.parse(page.querySelector("#main-container time.fixtime-second")?.textContent ?? "");
	return Number.isNaN(startMs) ? null : startMs;
}

async function fetchVirtualPage(contestId: string): Promise<Document> {
	const url = `https://atcoder.jp/contests/${contestId}/virtual`;
	const response = await fetch(url);
	if (!response.ok) throw new Error(`Failed to read ${url}: HTTP ${response.status}`);
	return new DOMParser().parseFromString(await response.text(), "text/html");
}

/**
 * 自分のバーチャル参加の開始時刻を調べる。登録していなければ null。
 * 開始時刻は参加のページにしか出ないので、登録のボタンを押した後は、次に開いたページで1回だけ読みに行く。
 */
export async function findVirtualStart(contestId: string): Promise<number | null> {
	const saved = virtualStarts.get(contestId);
	const save = (startMs: number | null, stale: boolean): void => virtualStarts.set(contestId, {startMs, stale}, serverNow());
	if (/^\/contests\/[^/]+\/virtual\/?$/.test(location.pathname)) {
		const startMs = parseVirtualStart(document);
		if (startMs !== null || saved) save(startMs, false);
		for (const form of document.querySelectorAll('#main-container form[action*="/virtual/"]')) {
			form.addEventListener("submit", () => save(startMs, true));
		}
		return startMs;
	}
	if (!saved?.stale) return saved?.startMs ?? null;
	try {
		const startMs = parseVirtualStart(await fetchVirtualPage(contestId));
		save(startMs, false);
		return startMs;
	} catch (error) {
		// 次に開いたページで読み直す
		console.warn("[AtCoder Rival AC Notifier]", error);
		return saved.startMs;
	}
}
