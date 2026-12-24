const ELAPSED_PATTERN = /^(\d+):(\d{2})$/;

/** 順位表の経過時間（`m:ss`）を秒にする。時間でなければ null。 */
export function parseElapsed(text: string): number | null {
	const match = ELAPSED_PATTERN.exec(text);
	return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}
