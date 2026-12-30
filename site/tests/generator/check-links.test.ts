import {expect, test} from "bun:test";
import {findBrokenLinks} from "../../generator/check-links";

const SITE = "https://someone.github.io/tools/";

const pages = (index: string): ReadonlyMap<string, string> => new Map([
	["index.html", index],
	["a/index.html", `<h2 id="使い方">使い方</h2>`],
	["assets/a.png", ""],
]);

test("つながるリンクには何も言わない", () => {
	const page = `<h1 id="top">題</h1><a href="#top">上</a><a href="/tools/">トップ</a><a href="/tools/a/#使い方">a</a><a href="/tools/a/#%E4%BD%BF%E3%81%84%E6%96%B9">a</a><a href="https://example.com/">外</a><img src="/tools/assets/a.png">`;
	expect(findBrokenLinks(pages(page), SITE)).toEqual([]);
});

test("無いページと見出し、直していないリンク、ほかのサイトから読み込むファイル、重なった ID を見つける", () => {
	const page = `<i id="x"></i><i id="x"></i><a href="#none">1</a><a href="/tools/b/">2</a><a href="/tools/a/#none">3</a><a href="../README.md">4</a><script src="https://example.com/a.js"></script>`;
	expect(findBrokenLinks(pages(page), SITE)).toEqual([
		"index.html: id is duplicated: x",
		"index.html: heading does not exist: #none",
		"index.html: page does not exist: /tools/b/",
		"index.html: heading does not exist: /tools/a/#none",
		"index.html: link is not resolved: ../README.md",
		"index.html: loads a file from another site: https://example.com/a.js",
	]);
});

test("サイトの URL から書いたリンクと、<noscript> の中のリンクも確かめる", () => {
	const page = `<a href="${SITE}a/?q=1#使い方">1</a><a href="${SITE}b/">2</a><noscript><a href="/tools/a/">3</a><a href="/tools/c/">4</a></noscript><a href="https://someone.github.io/other/">5</a>`;
	expect(findBrokenLinks(pages(page), SITE)).toEqual([
		"index.html: page does not exist: https://someone.github.io/tools/b/",
		"index.html: page does not exist: /tools/c/",
	]);
});

test("a の name も、リンクの先として数える", () => {
	expect(findBrokenLinks(pages(`<a name="x" id="x"></a><a name="y"></a><a href="#x">1</a><a href="#y">2</a>`), SITE)).toEqual([]);
});

test("見出しの後ろの # と、読み取れない % を見逃さない", () => {
	expect(findBrokenLinks(pages(`<i id="ok"></i><a href="#ok#bad">1</a><a href="#100%">2</a><a href="/tools/%/">3</a>`), SITE)).toEqual([
		"index.html: heading does not exist: #ok#bad",
		"index.html: URL cannot be decoded: #100%",
		"index.html: URL cannot be decoded: /tools/%/",
	]);
});

test("読み込み先を確かめられない書き方と、ほかのサイトの動画の画像を知らせる", () => {
	expect(findBrokenLinks(pages(`<img src="/tools/assets/a.png" srcset="b.png 2x"><video poster="https://example.com/a.png"></video><map><area href="/tools/b/"></map>`), SITE)).toEqual([
		"index.html: srcset is not supported: b.png 2x",
		"index.html: loads a file from another site: https://example.com/a.png",
		"index.html: page does not exist: /tools/b/",
	]);
});
