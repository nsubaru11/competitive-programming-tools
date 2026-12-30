/** URL かパスを、ファイルの場所、検索条件（? から）、見出し（# から）に分ける。3つをつなぐと、元の文字列に戻る。 */
export function splitUrl(url: string): {readonly path: string; readonly query: string; readonly fragment: string} {
	const [, path = "", query = "", fragment = ""] = /^([^?#]*)(\?[^#]*)?(#.*)?$/s.exec(url)!;
	return {path, query, fragment};
}
