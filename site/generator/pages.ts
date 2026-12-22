import {Glob} from "bun";
import type {PageEntry} from "./config";
import {html, Html} from "./html";
import type {DocumentLink} from "./markdown";

/** 説明ページ1つ分の場所。 */
export type Page = PageEntry & {
	/** `*` を使って、まとめて書いたページか。 */
	readonly matched: boolean;
};

/** `*` を使った項目を、当てはまるファイルごとのページに分ける。 */
export function expandPages(entries: readonly PageEntry[], root: string): readonly Page[] {
	return entries.flatMap(({source, path}): readonly Page[] => {
		const [before = "", after] = source.split("*");
		if (after === undefined) return [{source, path, matched: false}];
		const files = [...new Glob(source).scanSync(root)].map(file => file.replaceAll("\\", "/")).toSorted();
		if (files.length === 0) throw new Error(`No file matches ${source}`);
		return files.map(file => ({source: file, path: path.replace("*", file.slice(before.length, file.length - after.length)), matched: true}));
	});
}

export type NavigationItem = {readonly title: Html; readonly url: string};
export type NavigationGroup = {readonly title: Html | null; readonly items: readonly NavigationItem[]};

/**
 * ツールのページの一覧を作る。1つずつ書いたページは、書いた順に並べる。
 * `*` でまとめて書いたページは、先頭のページにあるリンクの順に並べ、リンクの前の見出しで分ける。
 * 先頭のページに説明を足せば一覧も変わるので、並び順を別に書かなくてよい。
 */
export function navigationOf(pages: readonly (NavigationItem & {readonly matched: boolean})[], links: readonly DocumentLink[], others: string): readonly NavigationGroup[] {
	const rest = new Map(pages.filter(page => page.matched).map(page => [page.url, page]));
	const groups = new Map<string, NavigationItem[]>();
	const add = (title: Html, items: readonly NavigationItem[]): void => {
		groups.set(title.text, [...groups.get(title.text) ?? [], ...items]);
	};
	for (const {url, heading} of links) {
		const page = rest.get(url);
		if (!page) continue;
		rest.delete(url);
		// 「4.1 表示」の番号は、並べると意味が無いので外す
		add(heading ? new Html(heading.text.replace(/^[\d.]+\s+/, "")) : html`${others}`, [page]);
	}
	if (rest.size > 0) add(html`${others}`, [...rest.values()]);
	return [
		{title: null, items: pages.filter(page => !page.matched)},
		...[...groups].map(([title, items]) => ({title: new Html(title), items})),
	];
}
