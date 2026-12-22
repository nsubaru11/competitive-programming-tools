import {type Stage, STAGES} from "./rivals";

/** 場面ごとの切り替え。live はコンテスト中、virtual はバーチャル参加中。 */
export type Scenes = {
	readonly live: boolean;
	readonly virtual: boolean;
};

export type Settings = {
	/** お気に入りの人の AC を通知する場面。 */
	readonly favorites: Scenes;
	/** 仮想の相手の AC を通知する場面。お気に入りの人の設定とは関係しない。 */
	readonly peer: Scenes;
	/** コンテストのページを操作していないときは、デスクトップ通知も出す。 */
	readonly desktop: boolean;
	/** 仮想の相手のレート。null なら自分のレートを使う。 */
	readonly peerRating: number | null;
	/** 仮想の相手のもとにする参加者の、レートの差の上限。 */
	readonly peerGap: number;
	/** 通知しない段階。 */
	readonly mutedStages: readonly Stage[];
	/** 通知しない人。お気に入りに足した人にはすぐ通知するよう、OFF にした人だけを持つ。 */
	readonly muted: readonly string[];
};

/** 上位のレートでも人数がそろいやすく、時刻が大きくずれない幅。 */
export const DEFAULT_PEER_GAP = 100;

const SETTINGS_KEY = "settings";
const MAX_RATING = 4000;

function isRating(value: unknown): value is number {
	return Number.isInteger(value) && Number(value) >= 1 && Number(value) <= MAX_RATING;
}

function toScenes(value: unknown): Scenes {
	const {live, virtual} = (value ?? {}) as Partial<Record<keyof Scenes, unknown>>;
	return {live: live !== false, virtual: virtual !== false};
}

/** レートと幅の入力欄の文字を読む。空なら null、範囲の外か整数でなければ undefined。 */
export function parseRating(text: string): number | null | undefined {
	if (text.trim() === "") return null;
	const value = Number(text);
	return isRating(value) ? value : undefined;
}

/** 設定を読む。無い項目と、形が違う項目は既定値にする。 */
export function loadSettings(): Settings {
	const stored = GM_getValue<Partial<Record<keyof Settings, unknown>>>(SETTINGS_KEY, {});
	const {mutedStages} = stored;
	return {
		favorites: toScenes(stored.favorites),
		peer: toScenes(stored.peer),
		desktop: stored.desktop !== false,
		peerRating: isRating(stored.peerRating) ? stored.peerRating : null,
		peerGap: isRating(stored.peerGap) ? stored.peerGap : DEFAULT_PEER_GAP,
		mutedStages: STAGES.filter(stage => Array.isArray(mutedStages) && mutedStages.includes(stage)),
		muted: Array.isArray(stored.muted) ? stored.muted.filter(name => typeof name === "string") : [],
	};
}

/** 一部の設定を変える。別のタブで変えた内容を戻さないよう、毎回読み直してから書く。 */
export function changeSettings(update: (current: Settings) => Partial<Settings>): void {
	const current = loadSettings();
	GM_setValue(SETTINGS_KEY, {...current, ...update(current)});
}

/** サイトの localStorage から JSON を読む。無いか壊れていれば undefined。 */
export function readJson(key: string): unknown {
	try {
		return JSON.parse(localStorage.getItem(key) ?? "null") ?? undefined;
	} catch {
		return undefined;
	}
}

type Saved<T> = Readonly<Record<string, {readonly value: T; readonly savedAt: number}>>;

/**
 * コンテストごとの記録。期限を過ぎたものは、次に書くときに捨てる。
 * 別のタブの書き込みがすぐに読めるので、サイトの localStorage に置く。Tampermonkey の保存領域には、その保証がない。
 */
export class Records<T> {
	private readonly key: string;
	private readonly lifetimeMs: number;

	constructor(name: string, lifetimeMs: number) {
		// サイトや他のスクリプトの値と重ならないようにする
		this.key = `atcoder-rival-ac-notifier:${name}`;
		this.lifetimeMs = lifetimeMs;
	}

	get(id: string): T | undefined {
		return this.load()[id]?.value;
	}

	set(id: string, value: T, now: number): void {
		const recent = Object.entries(this.load()).filter(([, {savedAt}]) => now - savedAt < this.lifetimeMs);
		localStorage.setItem(this.key, JSON.stringify({...Object.fromEntries(recent), [id]: {value, savedAt: now}}));
	}

	private load(): Saved<T> {
		return (readJson(this.key) ?? {}) as Saved<T>;
	}
}
