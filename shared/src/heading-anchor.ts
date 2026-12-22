/** GitHub が Markdown の見出しに付けるアンカーの名前。小文字にし、文字、数字、`_`、`-` だけを残して、空白を `-` にする。 */
export function headingAnchor(text: string): string {
	return text.toLowerCase().replace(/[^\p{L}\p{N}\p{M}_\- ]/gu, "").replace(/ /g, "-");
}
