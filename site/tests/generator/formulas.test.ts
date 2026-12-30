import {expect, test} from "bun:test";
import {takeFormulas} from "../../generator/formulas";

test("$ で挟んだ数式を取り出し、変換した HTML に戻す", () => {
	const {markdown, restore} = takeFormulas("時間は $n$、空間は $m$ です。");
	expect(markdown).not.toContain("$");
	expect(restore(`<p>${markdown}</p>`)).toEqual({html: "<p>時間は <math><mi>n</mi></math>、空間は <math><mi>m</mi></math> です。</p>", problems: []});
});

test("コードの中の $ と、数式の形をしていない $ は変えない", () => {
	const texts = [
		"`$a$` と ``$b$ ` $c$``",
		"```bash\necho $HOME $PATH\n```\n",
		"- 項目\n  ~~~\n  $a$\n  ~~~\n",
		"````md\n```\n$a$\n```\n````\n",
		"\\$a\\$",
		"$5 と $6",
		"$ a $",
	];
	for (const text of texts) expect(takeFormulas(text).markdown).toBe(text);
});

test("変換できない数式は、元の文字のまま出し、理由を知らせる", () => {
	const {markdown, restore} = takeFormulas("$a < \\quux$");
	expect(restore(markdown)).toEqual({html: "$a &lt; \\quux$", problems: ["formula cannot be converted: $a < \\quux$ (\\quux is not supported)"]});
});

test("別行立ての数式は使えないことを知らせる", () => {
	const {markdown, restore} = takeFormulas("$$a + b$$ と $n$");
	expect(restore(markdown)).toEqual({html: "$$a + b$$ と <math><mi>n</mi></math>", problems: ["display formula is not supported: $$a + b$$"]});
	const code = takeFormulas("    $$a$$");
	expect(code.restore(`<pre><code>${code.markdown.trim()}</code></pre>`)).toEqual({html: "<pre><code>$$a$$</code></pre>", problems: []});
});
