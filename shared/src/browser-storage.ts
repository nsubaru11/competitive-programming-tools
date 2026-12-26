/** 開いている間だけ覚えておく保存領域。 */
export class MemoryStorage implements Storage {
	readonly #items = new Map<string, string>();

	get length(): number {
		return this.#items.size;
	}

	key(index: number): string | null {
		return [...this.#items.keys()][index] ?? null;
	}

	getItem(key: string): string | null {
		return this.#items.get(key) ?? null;
	}

	setItem(key: string, value: string): void {
		this.#items.set(key, value);
	}

	removeItem(key: string): void {
		this.#items.delete(key);
	}

	clear(): void {
		this.#items.clear();
	}
}

/** ブラウザの保存領域。設定などで使えないときは、開いている間だけ覚えておくものを返す。name は、書き込めるかを試すキーに使うツールの名前。 */
export function openStorage(name: string): Storage {
	const key = `${name}:test`;
	try {
		localStorage.setItem(key, "");
		localStorage.removeItem(key);
		return localStorage;
	} catch {
		return new MemoryStorage();
	}
}
