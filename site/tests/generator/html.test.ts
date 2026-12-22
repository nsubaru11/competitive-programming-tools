import {expect, test} from "bun:test";
import {html, Html} from "../../generator/html";

test("差し込む文字列はエスケープし、HTML はそのまま入れる", () => {
	const name = `<b>"A" & 'B'</b>`;
	expect(html`<p title="${name}">${html`<i>${1}</i>`}${null}${[new Html("<hr>"), "<"]}</p>`.text)
		.toBe("<p title=\"&lt;b&gt;&quot;A&quot; &amp; &#x27;B&#x27;&lt;/b&gt;\"><i>1</i><hr>&lt;</p>");
});
