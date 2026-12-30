import {expect, test} from "bun:test";
import {Html} from "../../generator/html";
import {readSummary} from "../../generator/summary";

const read = (text: string): string | undefined => readSummary(new Html(text))?.text;

test("リンクだけの段落と画像を飛ばし、最初の文を概要にする", () => {
	expect(read(`<h1>題</h1>\n<p><a href="/">機能一覧へ戻る。</a> ・ <a href="/en/">English</a></p>\n<p><img src="a.png" alt="画面">画面です。</p>\n<blockquote>\n<p><code>a</code> を <a href="/b/">b</a> にします。</p>\n</blockquote>\n`)).toBe("a を b にします。");
});

test("最初の節の文までを探し、文が無ければ概要を作らない", () => {
	expect(read("<h1>題</h1>\n<h2>概要</h2>\n<p>節の文です。</p>\n")).toBe("節の文です。");
	expect(read("<h1>題</h1>\n<h2>一覧</h2>\n<table><tr><td>表。</td></tr></table>\n<ul>\n<li>\n<p>項目です。</p>\n</li>\n</ul>\n<h2>次</h2>\n<p>次の節です。</p>\n")).toBeUndefined();
	expect(read("<p>目次</p>\n")).toBeUndefined();
});

test("改行は英数字の間でだけ空白にし、数式と文字参照を文字のまま残す", () => {
	expect(read("<p>一行目\n二行目 A\nB は <math><mi>log</mi><mspace width=\".17em\"></mspace><mi>n</mi></math> &lt; 1 です。</p>\n")).toBe("一行目二行目 A B は log n &lt; 1 です。");
});
