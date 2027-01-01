/** 開催期間がこれを超えるコンテストは、常設とみなす。 */
const MAX_CONTEST_MS = 30 * 24 * 60 * 60 * 1000;

/** いつでも解ける常設のコンテスト（鉄則本、典型90問など）か。終わりの日時がずっと先に設定されている。 */
export function isPermanentContest({startMs, endMs}: {readonly startMs: number; readonly endMs: number}): boolean {
	return endMs - startMs > MAX_CONTEST_MS;
}
