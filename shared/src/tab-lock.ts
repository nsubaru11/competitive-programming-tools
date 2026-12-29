/** 同じストレージ領域のタブで順番を守る。ロックを取得できない環境では呼び出し側の待ち行列や時刻判定に任せる。 */
export async function withTabLock<T>(name: string, task: () => T | Promise<T>, signal?: AbortSignal): Promise<T> {
	signal?.throwIfAborted();
	let started = false;
	try {
		if (globalThis.navigator?.locks) {
			return await navigator.locks.request(name, signal ? {signal} : {}, () => {
				started = true;
				signal?.throwIfAborted();
				return task();
			});
		}
	} catch (error) {
		// 処理自体の失敗では再実行しない。
		if (started || signal?.aborted) throw error;
	}
	return task();
}

/** タブ間で共有する時刻。保存を拒否された場合も、このインスタンスでは間隔を守る。 */
export class SharedDeadline {
	private readonly key: string;
	private local = 0;

	constructor(key: string) {
		this.key = key;
	}

	read(): number {
		try {
			const value = Number(localStorage.getItem(this.key));
			if (Number.isFinite(value)) return Math.max(this.local, value);
		} catch {
			// ブラウザの設定で保存が許可されていない。
		}
		return this.local;
	}

	save(time: number): boolean {
		this.local = time;
		try {
			localStorage.setItem(this.key, String(time));
			return true;
		} catch {
			return false;
		}
	}
}
