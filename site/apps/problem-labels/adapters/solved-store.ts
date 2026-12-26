import {safeJsonParse} from "@cp-tools/shared";
import type {SolvedRecord} from "../load-solved";

/** 作者のサイトはどれも同じオリジンで、保存領域を共有する。ほかのツールと混ざらないように、キーの先頭に付ける。末尾は、保存する形の番号。 */
const RECORD = "problem-labels:atcoder:1";
const REPORTED = "problem-labels:reported:1";

/** AC の記録の保存先。どのメソッドも、保存できなければ何もしない。 */
export interface SolvedStore {
	/** AtCoder の記録。1人分だけを保存する。 */
	record(): SolvedRecord | null;
	setRecord(record: SolvedRecord | null): void;
	/** 利用者が自分で AC の印を付けた問題の ID。 */
	reported(): readonly string[];
	report(id: string, isSolved: boolean): void;
}

export function createSolvedStore(storage: Storage): SolvedStore {
	const write = (key: string, value: unknown): void => {
		try {
			storage.setItem(key, JSON.stringify(value));
		} catch {
			// 容量が足りなければ、開いている間だけの記録にする
		}
	};
	const reported = (): readonly string[] => safeJsonParse<readonly string[]>(storage.getItem(REPORTED) ?? "[]", []);
	return {
		record: () => safeJsonParse<SolvedRecord | null>(storage.getItem(RECORD) ?? "null", null),
		setRecord: record => record === null ? storage.removeItem(RECORD) : write(RECORD, record),
		reported,
		// 別のタブで付けた印を消さないように、書く直前に読み直す
		report: (id, isSolved) => write(REPORTED, [...reported().filter(other => other !== id), ...isSolved ? [id] : []]),
	};
}
