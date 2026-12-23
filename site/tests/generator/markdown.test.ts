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
	const {links, body} = render("[前](a.md)\n\n# 題\n\n## 表示\n\n[設定](b.md#c)\n");
	expect(links).toEqual([["/site/a.md", null], ["/site/b.md#c", "表示"]]);
	expect(body).toContain(`<a href="/site/b.md#c">設定</a>`);
});

test("画像の URL を直し、書いた幅に合わせて高さを決める", () => {
	const {body} = render(`![画面](a.png)\n\n<img src="b.png" alt="小さい画面" width="200">\n`);
	expect(body).toContain(`src="/image/a.png" alt="画面" loading="lazy" width="800" height="400"`);
	expect(body).toContain(`src="/image/b.png" alt="小さい画面" width="200" loading="lazy" height="100"`);
});

test("ほかのサイトの画像は、代わりの文字に置き換える", () => {
	const {body} = render("[![バージョン](https://example.com/badge.svg)](https://example.com/)\n");
	expect(body).not.toContain("<img");
	expect(body).toContain(">バージョン</a>");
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
