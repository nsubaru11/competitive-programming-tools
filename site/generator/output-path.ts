/** サイトの中の URL のパスに当たる、出力したファイルの場所。base はサイトの URL の先頭のパス。% の書き方が正しくなければ null。 */
export function outputPath(path: string, base: string): string | null {
	try {
		const inside = decodeURIComponent(path.slice(base.length));
		return inside === "" || inside.endsWith("/") ? `${inside}index.html` : inside;
	} catch {
		return null;
	}
}
