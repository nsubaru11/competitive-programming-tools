import {isArrayOf, isNumber, isObjectOf, isString} from "@domain/validation/guards";
import {type KeyValueStore, readStored} from "@application/ports/key-value-store";

export type PendingSubmission = {
	readonly id: string;
	readonly contestId: string;
	readonly taskName: string;
	readonly addedAt: number;
};

const isPendingList = isArrayOf(isObjectOf<PendingSubmission>({
	id: isString,
	contestId: isString,
	taskName: isString,
	addedAt: isNumber,
}));

const PENDING_LIFETIME_MS = 30 * 60 * 1000;
const FOCUS_REFRESH_MS = 1000;
const FOCUS_TIMEOUT_MS = 3000;

/**
 * 判定待ちの提出と、操作中のタブがあるかをタブ間で共有する。
 * 操作中のタブがあれば、そのタブが確認する。通知を画面の内側に出せるので。
 */
export class PendingSubmissions {
	private readonly state: KeyValueStore;
	private readonly pendingKey: string;
	private readonly lastFocusKey: string;

	/** 通信はサイトごとに行うので、記憶もサイトごとに分ける。AtCoder は、以前からのキーを使う。 */
	constructor(state: KeyValueStore, site = "atcoder") {
		this.state = state;
		const prefix = site === "atcoder" ? "result-notifier" : `result-notifier:${site}`;
		this.pendingKey = `${prefix}:pending`;
		this.lastFocusKey = `${prefix}:lastFocus`;
	}

	list(now: number): readonly PendingSubmission[] {
		const pending = readStored(this.state, this.pendingKey, isPendingList, []);
		return pending.filter(({addedAt}) => now - addedAt < PENDING_LIFETIME_MS);
	}

	add(submissions: readonly PendingSubmission[], now: number): void {
		const current = this.list(now);
		const known = new Set(current.map(({id}) => id));
		this.state.set(this.pendingKey, [...current, ...submissions.filter(({id}) => !known.has(id))]);
	}

	remove(ids: readonly string[], now: number): void {
		const removed = new Set(ids);
		this.state.set(this.pendingKey, this.list(now).filter(({id}) => !removed.has(id)));
	}

	/** 他のタブで登録や削除があったときに呼ぶ。解除する関数を返す。 */
	subscribe(listener: () => void): () => void {
		return this.state.subscribeRemote(this.pendingKey, listener);
	}

	markFocused(now: number): void {
		if (now - this.lastFocus() >= FOCUS_REFRESH_MS) this.state.set(this.lastFocusKey, now);
	}

	clearFocus(): void {
		this.state.set(this.lastFocusKey, 0);
	}

	/** このタブ以外のタブが操作されていれば真。 */
	isFocusedElsewhere(now: number): boolean {
		return now - this.lastFocus() < FOCUS_TIMEOUT_MS;
	}

	private lastFocus(): number {
		return readStored(this.state, this.lastFocusKey, isNumber, 0);
	}
}
