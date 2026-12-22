import {expect, test} from "bun:test";
import {findBrokenLinks} from "../../generator/check-links";

const pages = (index: string): ReadonlyMap<string, string> => new Map([
	["index.html", index],
	["a/index.html", `<h2 id="使い方">使い方</h2>`],
	["assets/a.png", ""],
]);

test("つながるリンクには何も言わない", () => {
	const page = `<h1 id="top">題</h1><a href="#top">上</a><a href="/tools/">トップ</a><a href="/tools/a/#使い方">a</a><a href="/tools/a/#%E4%BD%BF%E3%81%84%E6%96%B9">a</a><a href="https://example.com/">外</a><img src="/tools/assets/a.png">`;
	expect(findBrokenLinks(pages(page), "/tools/")).toEqual([]);
});

test("無いページと見出し、直していないリンク、ほかのサイトから読み込むファイル、重なった ID を見つける", () => {
	const page = `<i id="x"></i><i id="x"></i><a href="#none">1</a><a href="/tools/b/">2</a><a href="/tools/a/#none">3</a><a href="../README.md">4</a><script src="https://example.com/a.js"></script>`;
	expect(findBrokenLinks(pages(page), "/tools/")).toEqual([
		"index.html: id is duplicated: x",
		"index.html: heading does not exist: #none",
		"index.html: page does not exist: /tools/b/",
		"index.html: heading does not exist: /tools/a/#none",
		"index.html: link is not resolved: ../README.md",
		"index.html: loads a file from another site: https://example.com/a.js",
	]);
});
