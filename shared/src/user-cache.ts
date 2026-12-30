/** ユーザーごとに保存するもの。until は、どの時刻までのデータか（UNIX 時間の秒）。 */
export type CachedUser = {readonly user: string; readonly until: number};

/** 一度読んだユーザーのデータの保存先。大文字と小文字だけが違う ID は同じ人なので、1人分だけを保存する。 */
export interface UserCache<T extends CachedUser> {
	/** ID の大文字と小文字も合っているときだけ返す。 */
	get(user: string): T | null;

	/** 保存できなければ、何もしない。 */
	set(data: T): void;

	/** 保存してあるユーザーの ID。データの新しい順。 */
	users(): readonly string[];
}

export type UserCacheOptions<T extends CachedUser, P> = {
	/** キーの先頭に付ける名前。作者のサイトはどれも同じオリジンで、保存領域を共有するので、ほかと重ならない名前にする。 */
	readonly name: string;
	/** 保存する形の番号。形を変えたら上げる。前の番号のデータは捨てる。 */
	readonly format: number;
	/** user と until のほかを、小さい形にする。 */
	readonly pack: (data: T) => P;
	readonly unpack: (head: CachedUser, body: P) => T;
};

export function createUserCache<T extends CachedUser, P>(storage: Storage, {name, format, pack, unpack}: UserCacheOptions<T, P>): UserCache<T> {
	type Packed = readonly [user: string, until: number, body: P];
	const prefix = `${name}:${format}:`;
	const keyOf = (user: string): string => prefix + user.toLowerCase();
	const read = (key: string): Packed | null => {
		const text = storage.getItem(key);
		if (text === null) return null;
		try {
			return JSON.parse(text) as Packed;
		} catch {
			storage.removeItem(key);
			return null;
		}
	};
	const keysFrom = (start: string): readonly string[] => Array.from({length: storage.length}, (_, i) => storage.key(i) ?? "").filter(key => key.startsWith(start));
	for (const key of keysFrom(`${name}:`)) if (!key.startsWith(prefix)) storage.removeItem(key);
	const users = (): readonly string[] => keysFrom(prefix).flatMap(key => {
		const packed = read(key);
		return packed ? [packed] : [];
	}).sort((a, b) => b[1] - a[1]).map(([user]) => user);
	return {
		get: user => {
			const packed = read(keyOf(user));
			return packed?.[0] !== user ? null : unpack({user: packed[0], until: packed[1]}, packed[2]);
		},
		set: data => {
			const key = keyOf(data.user);
			const text = JSON.stringify([data.user, data.until, pack(data)] satisfies Packed);
			for (;;) {
				try {
					storage.setItem(key, text);
					return;
				} catch {
					// 容量が足りなければ、データが古いユーザーから消して入れ直す
					const oldest = users().filter(user => keyOf(user) !== key).at(-1);
					if (oldest === undefined) return;
					storage.removeItem(keyOf(oldest));
				}
			}
		},
		users,
	};
}
