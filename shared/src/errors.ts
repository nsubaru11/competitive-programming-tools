/** 元の例外をたどる深さの上限。cause が循環していても止まるようにする。 */
const MAX_CAUSES = 5;

/** 例外の文。Error でない値は、そのまま文字列にする。 */
export function errorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

/** 原因を調べるための詳細。スタックと、cause でつながる元の例外を並べる。利用者への案内には使わない。 */
export function errorDetails(error: unknown): string {
	const parts: string[] = [];
	let current = error;
	while (current !== undefined && parts.length < MAX_CAUSES) {
		const text = current instanceof Error ? current.stack || `${current.name}: ${current.message}` : String(current);
		parts.push(parts.length === 0 ? text : `Caused by: ${text}`);
		current = current instanceof Error ? current.cause : undefined;
	}
	return parts.join("\n");
}
