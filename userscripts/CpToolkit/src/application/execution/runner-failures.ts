import type {RunnerKind} from "@catalog/tables";
import {isNumber, isRecordOf} from "@domain/validation/guards";
import type {KeyValueStore} from "@application/ports/key-value-store";

const FAILURES_KEY = "easy-test:failed-runners";
/** この時間が過ぎたら、内部エラーになった実行先をまた選ぶ。 */
export const RETRY_AFTER_MS = 10 * 60_000;

type Store = Pick<KeyValueStore, "get" | "set">;

/** 実行環境の識別子から、失敗を記録する単位（実行先の種類）を求める。 */
export function runnerKindOf(runnerId: string): RunnerKind {
	if (runnerId.startsWith("url:")) return runnerId as RunnerKind;
	const prefix = runnerId.split(":", 1)[0]!;
	// AtCoder のコードテストの識別子だけは、種類の名前と違う
	return (prefix === "atcoder" ? "judge" : prefix) as RunnerKind;
}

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

	has(kind: RunnerKind): boolean {
		return (this.read()[kind] ?? 0) > this.now();
	}

	add(kind: RunnerKind): void {
		this.store.set(FAILURES_KEY, {...this.read(), [kind]: this.now() + RETRY_AFTER_MS});
	}

	delete(kind: RunnerKind): void {
		const next = {...this.read()};
		if (next[kind] === undefined) return;
		delete next[kind];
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
