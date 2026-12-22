import {compareVersionNumbers, parseVersion} from "@cp-tools/shared";

/** 更新確認で使える数値だけのバージョン表記か。 */
export function isVersion(text: string): boolean {
	return parseVersion(text) !== null;
}

/** latest が current より新しいか。どちらかがバージョンとして読めなければ、新しいとはみなさない。 */
export function isNewerVersion(latest: string, current: string): boolean {
	const left = parseVersion(latest);
	const right = parseVersion(current);
	if (left === null || right === null) return false;
	return compareVersionNumbers(left, right) > 0;
}

/** UserScript のヘッダーから、`// @version 1.2.3` のような項目の値を読む。無ければ null。 */
export function readMetadataValue(metadata: string, key: string): string | null {
	for (const line of metadata.split("\n")) {
		const match = /^\s*\/\/\s*@(\S+)\s+(.*?)\s*$/.exec(line);
		if (match && match[1] === key && match[2] !== "") return match[2]!;
	}
	return null;
}

/** 変更履歴の見出し（`### 3.3.0`）に GitHub が付ける anchor。`.` を除いた形になる。 */
export function changelogAnchor(version: string): string {
	return version.replaceAll(".", "");
}

/** https の URL のホストを返す。https でなければ null。 */
export function httpsHostOf(url: string): string | null {
	return /^https:\/\/([^/:?#@]+)(?=[/:?#]|$)/i.exec(url)?.[1]?.toLowerCase() ?? null;
}
