import type {UserRecords} from "../domain/record";
import type {UserStore} from "../load-user";

/** 作者のサイトはどれも同じオリジンで、保存領域を共有する。ほかのツールと混ざらないように、キーの先頭に付ける。 */
const NAME = "solve-times:";

/** 保存する形の番号。形や計算のしかたを変えたら上げる。前の番号の記録は、捨てて読み直す。 */
const FORMAT = 1;

/** 保存する形。項目の名前を省いて小さくする。 */
type PackedUser = [user: string, fetchedAt: number, readUntil: number, records: PackedRecord[]];
type PackedRecord = [id: string, start: number, end: number, rated: 0 | 1, solves: [letter: string, elapsed: number, wrong: number][]];

function pack({user, fetchedAt, readUntil, records}: UserRecords): PackedUser {
	return [user, fetchedAt, readUntil, records.map(({id, start, end, rated, solves}) => [id, start, end, rated ? 1 : 0, solves.map(({letter, elapsed, wrong}) => [letter, elapsed, wrong])])];
}

function unpack([user, fetchedAt, readUntil, records]: PackedUser): UserRecords {
	return {
		user,
		fetchedAt,
		readUntil,
		records: records.map(([id, start, end, rated, solves]) => ({id, start, end, rated: rated === 1, solves: solves.map(([letter, elapsed, wrong]) => ({letter, elapsed, wrong}))})),
	};
}

/** ユーザーごとの記録を storage に保存する。edition は計算に使ったデータの番号で、変わると前の記録を捨てる。 */
export function createUserStore(storage: Storage, edition: number): UserStore {
	const prefix = `${NAME}${FORMAT}.${edition}:`;
	const keyOf = (user: string): string => prefix + user.toLowerCase();
	const read = (key: string): UserRecords | null => {
		const text = storage.getItem(key);
		if (text === null) return null;
		try {
			return unpack(JSON.parse(text) as PackedUser);
		} catch {
			storage.removeItem(key);
			return null;
		}
	};
	const keysFrom = (start: string): readonly string[] => Array.from({length: storage.length}, (_, i) => storage.key(i) ?? "").filter(key => key.startsWith(start));
	for (const key of keysFrom(NAME)) if (!key.startsWith(prefix)) storage.removeItem(key);
	/** 保存してある全員の記録。最近取得した順。 */
	const all = (): readonly UserRecords[] => keysFrom(prefix).flatMap(key => read(key) ?? []).toSorted((a, b) => b.fetchedAt - a.fetchedAt);
	return {
		get: user => read(keyOf(user)),
		set: data => {
			const key = keyOf(data.user);
			const text = JSON.stringify(pack(data));
			for (;;) {
				try {
					storage.setItem(key, text);
					return;
				} catch {
					// 容量が足りなければ、取得が古いユーザーから消して入れ直す
					const oldest = all().findLast(({user}) => keyOf(user) !== key);
					if (!oldest) return;
					storage.removeItem(keyOf(oldest.user));
				}
			}
		},
		users: () => all().map(({user}) => user),
	};
}
