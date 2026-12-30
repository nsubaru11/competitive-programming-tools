import {splitUrl} from "@cp-tools/shared";
import {Html} from "./html";
import type {MarkdownDocument} from "./markdown";
import type {Page} from "./pages";

/** 一覧に並べるページ。 */
export type NavigationPage = Pick<Page, "path" | "matched"> & {
	readonly url: string;
	readonly document: Pick<MarkdownDocument, "title" | "links">;
};

/** 一覧の1項目。below は、その下の階層のページ。 */
export type NavigationItem = {readonly title: Html; readonly url: string; readonly below: readonly NavigationItem[]};
export type NavigationGroup = {readonly title: Html | null; readonly items: readonly NavigationItem[]};

/** path の上の階層で、いちばん近いページ。 */
function parentOf<T>(path: string, pages: ReadonlyMap<string, T>): T | null {
	const parts = path.split("/").slice(0, -1);
	for (let depth = parts.length - 1; depth > 0; depth--) {
		const parent = pages.get(`${parts.slice(0, depth).join("/")}/`);
		if (parent) return parent;
	}
	return null;
}

/**
 * page の下に並べるページを、見出しで分ける。1つずつ書いたページは、書いた順に、見出しを付けずに並べる。
 * まとめて書いたページは、page の文書のリンクの順に並べ、リンクの前の見出しで分ける。
 * 文書に説明を足せば一覧も変わるので、並び順を別に書かなくてよい。
 */
function groupsBelow<T extends NavigationPage>({document}: T, pages: readonly T[], others: string): readonly {title: string | null; pages: readonly T[]}[] {
	const rest = new Map(pages.filter(page => page.matched).map(page => [page.url, page]));
	const groups = new Map<string | null, T[]>([[null, pages.filter(page => !page.matched)]]);
	const add = (title: string | null, added: readonly T[]): void => {
		groups.set(title, [...groups.get(title) ?? [], ...added]);
	};
	for (const {url, heading} of document.links) {
		// ページの途中の見出しを指すリンクも、そのページへのリンクとして数える
		const page = rest.get(splitUrl(url).path);
		if (!page) continue;
		rest.delete(page.url);
		// 文書の題のすぐ下にあるリンクには、見出しを付けない。「4.1 表示」の番号は、並べると意味が無いので外す
		add(heading === null || heading.text === document.title.text ? null : heading.text.replace(/^[\d.]+\s+/, ""), [page]);
	}
	if (rest.size > 0) add(Bun.escapeHTML(others), [...rest.values()]);
	return [...groups].map(([title, items]) => ({title, pages: items}));
}

/**
 * 項目のページの一覧を作る。先頭のページと、そのすぐ下のページを並べ、さらに下のページは below に入れる。
 * 上下の関係は、サイトの中の場所（path）の階層で決める。リンクしていないページは、others の見出しで最後に置く。
 */
export function navigationOf(pages: readonly NavigationPage[], others: string): readonly NavigationGroup[] {
	const first = pages[0]!;
	const byPath = new Map(pages.map(page => [page.path, page]));
	const children = Map.groupBy(pages.slice(1), page => parentOf(page.path, byPath) ?? first);
	const itemsOf = (listed: readonly NavigationPage[]): readonly NavigationItem[] => listed.map(page => ({
		title: page.document.title,
		url: page.url,
		below: page === first ? [] : itemsOf(groupsBelow(page, children.get(page) ?? [], others).flatMap(group => group.pages)),
	}));
	return groupsBelow(first, children.get(first) ?? [], others).map(group => ({
		title: group.title === null ? null : new Html(group.title),
		items: itemsOf(group.title === null ? [first, ...group.pages] : group.pages),
	}));
}

/** 一覧の項目から url のページまでの道のり。最後が url のページで、一覧に無ければ空。 */
export function trailTo(url: string, items: readonly NavigationItem[]): readonly NavigationItem[] {
	for (const item of items) {
		if (item.url === url) return [item];
		const rest = trailTo(url, item.below);
		if (rest.length > 0) return [item, ...rest];
	}
	return [];
}
