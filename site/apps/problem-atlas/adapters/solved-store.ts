import {safeJsonParse} from "@cp-tools/shared";

/** 作者のサイトはどれも同じオリジンで、保存領域を共有する。ほかのツールと混ざらないように、キーの先頭に付ける。 */
const USER = "problem-atlas:user";
/** 末尾は、保存する形の番号。 */
const REPORTED = "problem-atlas:reported:1";

/** 表示している人と、自分で付けた印の保存先。どのメソッドも、保存できなければ何もしない。提出は、ほかのツールと共用の場所に保存する。 */
export interface SolvedStore {
	/** 最後に表示した人の AtCoder の ID。 */
	user(): string | null;

	setUser(user: string | null): void;

	/** 利用者が自分で AC の印を付けた問題の ID。 */
	reported(): readonly string[];

	report(id: string, isSolved: boolean): void;
}

export function createSolvedStore(storage: Storage): SolvedStore {
	const write = (key: string, value: string): void => {
		try {
			storage.setItem(key, value);
		} catch {
			// 容量が足りなければ、開いている間だけの記録にする
		}
	};
	const reported = (): readonly string[] => safeJsonParse<readonly string[]>(storage.getItem(REPORTED) ?? "[]", []);
	return {
		user: () => storage.getItem(USER),
		setUser: user => user === null ? storage.removeItem(USER) : write(USER, user),
		reported,
		// 別のタブで付けた印を消さないように、書く直前に読み直す
		report: (id, isSolved) => write(REPORTED, JSON.stringify([...reported().filter(other => other !== id), ...isSolved ? [id] : []])),
	};
}
