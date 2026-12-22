import {expect, test} from "bun:test";
import {Html} from "../../generator/html";
import {expandPages, navigationOf} from "../../generator/pages";
import {createRepository} from "./repository-folder";

const root = await createRepository({"tool/README.md": "", "tool/docs/b/README.md": "", "tool/docs/a/README.md": "", "tool/docs/a/README.en.md": ""});

test("* を使った項目を、当てはまるファイルごとのページに分ける", () => {
	const pages = expandPages([{source: "tool/README.md", path: "tool/"}, {source: "tool/docs/*/README.md", path: "tool/*/"}], root);
	expect(pages).toEqual([
		{source: "tool/README.md", path: "tool/", matched: false},
		{source: "tool/docs/a/README.md", path: "tool/a/", matched: true},
		{source: "tool/docs/b/README.md", path: "tool/b/", matched: true},
	]);
});

test("* に当てはまるファイルが無ければ、エラーにする", () => {
	expect(() => expandPages([{source: "none/*/README.md", path: "none/*/"}], root)).toThrow("No file matches none/*/README.md");
});

test("ページの一覧を、先頭のページのリンクの順に並べ、見出しで分ける", () => {
	const page = (name: string, matched: boolean) => ({title: new Html(name), url: `/${name}/`, matched});
	const pages = [page("top", false), page("settings", false), page("a", true), page("b", true), page("c", true), page("d", true)];
	const heading = (text: string) => new Html(text);
	const links = [
		{url: "/settings/", heading: heading("1. はじめに")},
		{url: "/c/", heading: heading("4.1 表示")},
		{url: "https://example.com/", heading: heading("4.1 表示")},
		{url: "/a/", heading: heading("4.2 提出")},
		{url: "/b/", heading: heading("4.1 表示")},
		{url: "/c/", heading: heading("5. 補足")},
	];
	const groups = navigationOf(pages, links, "そのほか").map(({title, items}) => [title?.text ?? null, items.map(item => item.url)]);
	expect(groups).toEqual([
		[null, ["/top/", "/settings/"]],
		["表示", ["/c/", "/b/"]],
		["提出", ["/a/"]],
		["そのほか", ["/d/"]],
	]);
});
