import crypto from "node:crypto";

/** 文字列を順に連ねたものの MD5（16進）。キャッシュの名前や設定の変化の検出に使う。 */
export function md5(...parts: string[]): string {
	const hash = crypto.createHash("md5");
	for (const part of parts) hash.update(part);
	return hash.digest("hex");
}
