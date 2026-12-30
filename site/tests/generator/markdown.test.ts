import {expect, test} from "bun:test";
import {renderDocument, type LinkResolver} from "../../generator/markdown";

/** リンクの前に印を付けるだけの、仮の変換。 */
const resolver: LinkResolver = {
	link: href => `/site/${href}`,
	image: src => src.startsWith("https:") ? null : {url: `/image/${src}`, size: {width: 800, height: 400}},
};

function render(markdown: string) {
	const {title, headings, links, body} = renderDocument(markdown, resolver);
	return {
		title: title.text,
		headings: headings.map(({level, id, text}) => [level, id, text.text]),
		links: links.map(({url, heading}) => [url, heading?.text ?? null]),
		body: body.text,
	};
}

test("見出しに GitHub と同じ ID を付け、同じ見出しの2つ目からは番号を足す", () => {
	const {title, headings, body} = render("# CP Toolkit\n\n## 1. `lr` & 設定\n\n## 例\n\n### 例\n");
	expect(title).toBe("CP Toolkit");
	expect(headings).toEqual([
		[1, "cp-toolkit", "CP Toolkit"],
		[2, "1-lr--設定", "1. lr &amp; 設定"],
		[2, "例", "例"],
		[3, "例-1", "例"],
	]);
	expect(body).toContain(`<h3 id="例-1">例</h3>`);
});

test("リンクを直し、それぞれの直前の見出しを返す", () => {
	const {links, body} = render("[前](a.md)\n\n## 表示\n\n[設定](b.md#c)\n");
	expect(links).toEqual([["/site/a.md", null], ["/site/b.md#c", "表示"]]);
	expect(body).toContain(`<a href="/site/b.md#c">設定</a>`);
});

test("画像の URL を直し、書いた幅に合わせて高さを決める", () => {
	const {body} = render(`## 見出し\n\n![画面](a.png)\n\n<img src="b.png" alt="小さい画面" width="200">\n`);
	expect(body).toContain(`src="/image/a.png" alt="画面" loading="lazy" width="800" height="400"`);
	expect(body).toContain(`src="/image/b.png" alt="小さい画面" width="200" loading="lazy" height="100"`);
});

test("開いてすぐ見える、最初の h2 より前の画像は、読み込みを遅らせない", () => {
	const {body} = render("# 題\n\n![最初](a.png)\n\n## 使い方\n\n![次](b.png)\n");
	expect(body).toContain(`alt="最初" width="800"`);
	expect(body).toContain(`alt="次" loading="lazy"`);
});

test("ほかのサイトの画像は、代わりの文字に置き換える", () => {
	const {body} = render("[![バージョン](https://example.com/badge.svg)](https://example.com/)\n");
	expect(body).not.toContain("<img");
	expect(body).toContain(">バージョン</a>");
});

test("題より前に並べたバッジは載せず、ほかの内容は残す", () => {
	const badges = "![Java 24](https://example.com/java.svg)\n[![バージョン](https://example.com/version.svg)](a.md)\n\n";
	const {title, links, body} = render(`${badges}# 題\n\n[設定](b.md)\n`);
	expect(title).toBe("題");
	expect(links).toEqual([["/site/b.md", "題"]]);
	expect(body).toStartWith(`<h1 id="題">題</h1>`);
	expect(render(`${badges}前書き\n\n# 題\n`).body).toStartWith("<p>前書き</p>");
	expect(render("![ロゴ](logo.png)\n\n# 題\n").body).toStartWith("<p><img ");
	expect(render(`<div align="center">\n<h1>題</h1>\n</div>\n`).body).toStartWith(`<div align="center">`);
});

test("数式を、表の中と見出しの中でも変換する", () => {
	const {headings, body} = render("# 計算量 $n$\n\n| 操作 | 時間 |\n|------|------|\n| 追加 | $\\lvert V\\rvert$ |\n");
	expect(headings).toEqual([[1, "計算量-n", "計算量 n"]]);
	expect(body).toContain("<td>追加</td>");
	expect(body).toMatch(/<td><math>.*<mi>V<\/mi>.*<\/math><\/td>/);
});

test("表を横に送れる枠に入れ、GitHub のために書いた色と余白を除く", () => {
	const {body} = render(`<table><tr><th style="color: red">機能&emsp;&emsp;</th><td>a&amp;b&emsp;</td></tr></table>\n`);
	expect(body).toContain(`<div class="table"><table>`);
	expect(body).toContain("</table></div>");
	expect(body).toContain("<th>機能</th><td>a&amp;b</td>");
});

test("コードとリンク先と代わりの文字の中の $ は、数式にしない", () => {
	const code = (markdown: string): string | undefined => /<code>([\s\S]*?)<\/code>/.exec(render(markdown).body)?.[1]?.trim();
	expect(code("前\n\n    a $n$ < $\\quux$\n")).toBe("a $n$ &lt; $\\quux$");
	expect(code("> ~~~\n> $n$\n> ~~~\n")).toBe("$n$");
	expect(code("~~~\n$n$\n")).toBe("$n$");
	const {links, body} = render("[$n$](b.md?a=$m$) <https://example.com/?a=$k$> ![図 $n$](https://example.com/a.png)\n");
	expect(links.map(([url]) => url)).toEqual(["/site/b.md?a=$m$", "/site/https://example.com/?a=$k$"]);
	expect(body).toContain("<math><mi>n</mi></math></a>");
	expect(body).toContain(">https://example.com/?a=$k$</a>");
	expect(body).toContain("図 $n$");
	expect(renderDocument("    $\\quux$ $$a$$\n", resolver).problems).toEqual([]);
});

test("番号を足した ID が、ほかの見出しと重ならないようにする", () => {
	expect(render("## A\n\n## A-1\n\n## A\n").headings.map(([, id]) => id)).toEqual(["a", "a-1", "a-2"]);
});

test("文書に書いた見出しの ID を残し、ID を付けられない見出しを知らせる", () => {
	expect(render(`<h2 id="custom">題</h2>\n`).body).toContain(`<h2 id="custom">題</h2>`);
	expect(renderDocument("## !!!\n", resolver).problems).toEqual(["heading needs a letter or a digit to be linked: !!!"]);
});

test("画像の代わりの文字を、書いたとおりに出す", () => {
	expect(render("![A & B](https://example.com/a.png)\n").body).toContain("<p>A &amp; B</p>");
	expect(render(`<img src="https://example.com/a.png" alt="a<b>c">\n`).body).toContain("a&lt;b&gt;c");
});

test("数ではない幅は使わず、画像の大きさにする", () => {
	expect(render(`<img src="b.png" width="50%">\n`).body).toContain(`width="800" height="400"`);
});

test("題より前に URL で書いた自分のリポジトリの画像は、バッジとして除かない", () => {
	const own: LinkResolver = {...resolver, image: src => src.includes("/own/") ? {url: "/image/logo.png", size: null} : null};
	expect(renderDocument("![ロゴ](https://example.com/own/logo.png)\n\n# 題\n", own).body.text).toStartWith(`<p><img src="/image/logo.png"`);
	expect(renderDocument("![バッジ](https://example.com/a.svg)\n\n# 題\n", own).body.text).toStartWith("<h1");
});
