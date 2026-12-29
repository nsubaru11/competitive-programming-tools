type LockTask = () => unknown;

/** 名前ごとに受け付けた順で1件ずつ実行する、Web Locks の代役を置く。元に戻す関数を返す。 */
export function stubLocks(): () => void {
	const lasts = new Map<string, Promise<unknown>>();
	const request = (name: string, ...rest: readonly [LockTask] | readonly [object, LockTask]): Promise<unknown> => {
		const task = rest.at(-1) as LockTask;
		const result = (lasts.get(name) ?? Promise.resolve()).then(task);
		lasts.set(name, result.catch(() => undefined));
		return result;
	};
	return replaceLocks({request});
}

/** navigator.locks を置き換える。undefined なら、Web Locks が無い環境になる。元に戻す関数を返す。 */
export function replaceLocks(value: object | undefined): () => void {
	const descriptor = Object.getOwnPropertyDescriptor(navigator, "locks");
	Object.defineProperty(navigator, "locks", {value, configurable: true});
	return () => {
		if (descriptor) Object.defineProperty(navigator, "locks", descriptor);
		else Reflect.deleteProperty(navigator, "locks");
	};
}
