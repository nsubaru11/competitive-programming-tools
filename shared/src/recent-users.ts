import {safeJsonParse} from "./json";
import type {CachedUser, UserCache} from "./user-cache";

/** 作者のサイトはどれも同じオリジンで、保存領域を共有する。どのツールで入力しても、同じ履歴に入れる。 */
const KEY = "atcoder-recent-users";

/** 入力した AtCoder の ID の履歴。消しても、保存してある提出などのデータは残る。 */
export interface RecentUsers {
	/** 新しい順。打ち間違えた ID を出さないように、データを保存してある人だけにする。 */
	users(): readonly string[];

	/** 利用者が入力したときだけ呼ぶ。URL から開いたときや読み足したときにも呼ぶと、消した ID が戻ってしまう。 */
	add(user: string): void;
	remove(user: string): void;
	clear(): void;
}

/** 履歴がまだ無ければ、saved に保存してある人を最初の履歴にする。 */
export function createRecentUsers(storage: Storage, saved: Pick<UserCache<CachedUser>, "users">): RecentUsers {
	const users = (): readonly string[] => {
		const known = saved.users();
		return safeJsonParse<readonly string[]>(storage.getItem(KEY) ?? "[]", []).filter(user => known.includes(user));
	};
	const without = (user: string): readonly string[] => users().filter(other => other !== user);
	const write = (next: readonly string[]): void => {
		try {
			storage.setItem(KEY, JSON.stringify(next));
		} catch {
			// 容量が足りなければ、履歴を変えない
		}
	};
	// 後から URL で開いた人が混ざらないように、最初に決めておく
	if (storage.getItem(KEY) === null) write(saved.users());
	return {
		users,
		add: user => write([user, ...without(user)]),
		remove: user => write(without(user)),
		clear: () => write([]),
	};
}
