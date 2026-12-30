/** GitHub が Markdown の見出しに付けるアンカーの名前。小文字にし、文字、数字、`_`、`-` だけを残して、空白を `-` にする。 */
export function headingAnchor(text: string): string {
	return text.toLowerCase().replace(/[^\p{L}\p{N}\p{M}_\- ]/gu, "").replace(/ /g, "-");
}

/**
 * 1つの文書の見出しに、順にアンカーの名前を付ける関数を作る。
 * GitHub と同じく、同じ名前の2つ目からは番号を足し、番号を足した名前がほかの見出しと同じなら、次の番号にする。
 */
export function createAnchorNamer(): (text: string) => string {
	const used = new Map<string, number>();
	return text => {
		const base = headingAnchor(text);
		let count = used.get(base) ?? 0;
		let name = base;
		while (used.has(name)) name = `${base}-${++count}`;
		used.set(name, 0);
		used.set(base, count);
		return name;
	};
}
