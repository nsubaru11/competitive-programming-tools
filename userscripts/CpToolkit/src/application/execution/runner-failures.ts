import {isNumber, isRecordOf} from "@domain/validation/guards";
import type {KeyValueStore} from "@application/ports/key-value-store";

const FAILURES_KEY = "easy-test:failed-runners";
/** この時間が過ぎたら、内部エラーになった実行先をまた選ぶ。 */
export const RETRY_AFTER_MS = 10 * 60_000;

type Store = Pick<KeyValueStore, "get" | "set">;

function memoryStore(): Store {
	const values = new Map<string, unknown>();
	return {get: key => values.get(key), set: (key, value) => void values.set(key, value)};
}

/** 内部エラーになった実行先の記録。問題のページを移っても選び直さないように保存する。 */
export class RunnerFailures {
	private readonly store: Store;
	private readonly now: () => number;

	constructor(store: Store = memoryStore(), now: () => number = Date.now) {
		this.store = store;
		this.now = now;
	}

	remaining(key: string): number {
		return Math.max(0, (this.read()[key] ?? 0) - this.now());
	}

	snapshot(): ReadonlySet<string> {
		const now = this.now();
		return new Set(Object.entries(this.read()).filter(([, until]) => until > now).map(([key]) => key));
	}

	has(key: string): boolean {
		return (this.read()[key] ?? 0) > this.now();
	}

	add(key: string): void {
		this.store.set(FAILURES_KEY, {...this.read(), [key]: this.now() + RETRY_AFTER_MS});
	}

	delete(key: string): void {
		const next = {...this.read()};
		if (next[key] === undefined) return;
		delete next[key];
		this.store.set(FAILURES_KEY, next);
	}

	clear(): void {
		this.store.set(FAILURES_KEY, {});
	}

	private read(): Readonly<Record<string, number>> {
		const value = this.store.get(FAILURES_KEY);
		return isRecordOf(isNumber)(value) ? value : {};
	}
}
