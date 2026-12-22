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

/** 開始時刻を予約して登録できるので、余裕を持って残す。 */
const VIRTUAL_START_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;
const virtualStarts = new Records<VirtualStart>("virtual-starts", VIRTUAL_START_LIFETIME_MS);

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

/** 問題のページなら、その問題の ID を返す。 */
export function taskIdOf(pathname: string): string | null {
	return /^\/contests\/[^/]+\/tasks\/([^/]+)\/?$/.exec(pathname)?.[1] ?? null;
}

/** AtCoder のお気に入り。自分は除く。 */
export function readFavorites(): readonly string[] {
	const names = readJson("fav");
	return Array.isArray(names) ? names.filter(name => typeof name === "string" && name !== currentUser()) : [];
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
