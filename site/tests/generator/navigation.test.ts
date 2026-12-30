import {expect, test} from "bun:test";
import {Html} from "../../generator/html";
import {navigationOf, trailTo, type NavigationItem, type NavigationPage} from "../../generator/navigation";

/** 仮のページ。links には、リンク先の path と、その前の見出しを並べる。 */
function page(path: string, matched: boolean, links: readonly (readonly [path: string, heading: string | null])[] = []): NavigationPage {
	return {
		path,
		matched,
		url: `/${path}`,
		document: {title: new Html(path), links: links.map(([to, heading]) => ({url: `/${to}`, heading: heading === null ? null : new Html(heading)}))},
	};
}

/** 一覧を、URL と、その下のページの組にする。 */
function urlsOf(items: readonly NavigationItem[]): readonly unknown[] {
	return items.map(({url, below}) => below.length === 0 ? url : [url, urlsOf(below)]);
}

function groupsOf(pages: readonly NavigationPage[]): readonly unknown[] {
	return navigationOf(pages, "そのほか").map(({title, items}) => [title?.text ?? null, urlsOf(items)]);
}

test("まとめて書いたページを、先頭のページのリンクの順に並べ、見出しで分ける", () => {
	const top = page("top/", false, [
		["top/settings/", "1. はじめに"],
		["top/c/", "4.1 表示"],
		["other/", "4.1 表示"],
		["top/a/", "4.2 提出"],
		["top/b/", "4.1 表示"],
		["top/c/", "5. 補足"],
	]);
	expect(groupsOf([top, page("top/settings/", false), page("top/a/", true), page("top/b/", true), page("top/c/", true), page("top/d/", true)])).toEqual([
		[null, ["/top/", "/top/settings/"]],
		["表示", ["/top/c/", "/top/b/"]],
		["提出", ["/top/a/"]],
		["そのほか", ["/top/d/"]],
	]);
});

test("1つずつ書いたページは、リンクがあっても書いた順に並べる", () => {
	const top = page("top/", false, [["top/b/", "説明"], ["top/a/", "説明"]]);
	expect(groupsOf([top, page("top/a/", false), page("top/b/", false)])).toEqual([[null, ["/top/", "/top/a/", "/top/b/"]]]);
});

test("題のすぐ下でリンクしているページには、見出しを付けない", () => {
	const top = page("top/", true, [["top/b/", "top/"], ["top/a/", null], ["top/c/", "内部"]]);
	expect(groupsOf([top, page("top/a/", true), page("top/b/", true), page("top/c/", true)])).toEqual([
		[null, ["/top/", "/top/b/", "/top/a/"]],
		["内部", ["/top/c/"]],
	]);
});

test("下の階層のページを、上のページのリンクの順に、上のページの下へ入れる", () => {
	const pages = [
		page("top/", true, [["top/tree/", null], ["top/array/", null]]),
		page("top/array/", true),
		// top/graph/ のページが無いので、先頭のページの下に入る
		page("top/graph/Dijkstra/", true),
		page("top/tree/", true, [["top/tree/BTree/", "一覧"], ["top/tree/AVL/", "ほかの一覧"]]),
		page("top/tree/AVL/", true),
		page("top/tree/BTree/", true),
		page("top/tree/Trie/", true),
	];
	expect(groupsOf(pages)).toEqual([
		[null, ["/top/", ["/top/tree/", ["/top/tree/BTree/", "/top/tree/AVL/", "/top/tree/Trie/"]], "/top/array/"]],
		["そのほか", ["/top/graph/Dijkstra/"]],
	]);
});

test("一覧の項目から、ページまでの道のりを返す", () => {
	const groups = navigationOf([page("top/", true), page("top/tree/", true), page("top/tree/AVL/", true)], "そのほか");
	const items = groups.flatMap(group => group.items);
	expect(trailTo("/top/", items).map(item => item.url)).toEqual(["/top/"]);
	expect(trailTo("/top/tree/AVL/", items).map(item => item.url)).toEqual(["/top/tree/", "/top/tree/AVL/"]);
	expect(trailTo("/none/", items)).toEqual([]);
});

test("ページの途中の見出しを指すリンクでも、そのページを見出しの下に並べる", () => {
	const top = {...page("top/", true), document: {title: new Html("top/"), links: [{url: "/top/a/#使い方", heading: new Html("内部")}, {url: "/top/a/", heading: new Html("補足")}]}};
	expect(groupsOf([top, page("top/a/", true)])).toEqual([[null, ["/top/"]], ["内部", ["/top/a/"]]]);
});
