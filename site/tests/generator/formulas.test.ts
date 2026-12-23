import {expect, test} from "bun:test";
import {takeFormulas} from "../../generator/formulas";

test("$ で挟んだ数式を取り出し、変換した HTML に戻す", () => {
	const {markdown, problems, restore} = takeFormulas("時間は $n$、空間は $m$ です。");
	expect(problems).toEqual([]);
	expect(markdown).not.toContain("$");
	expect(restore(`<p>${markdown}</p>`)).toBe("<p>時間は <math><mi>n</mi></math>、空間は <math><mi>m</mi></math> です。</p>");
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
	const {markdown, problems, restore} = takeFormulas("$a < \\quux$");
	expect(problems).toEqual(["formula cannot be converted: $a < \\quux$ (\\quux is not supported)"]);
	expect(restore(markdown)).toBe("$a &lt; \\quux$");
});

test("別行立ての数式は使えないことを知らせる", () => {
	const {markdown, problems} = takeFormulas("$$a + b$$ と $n$");
	expect(problems).toEqual(["display formula is not supported: $$a + b$$"]);
	expect(markdown).toStartWith("$$a + b$$ と ");
	expect(takeFormulas("`$$a$$`").problems).toEqual([]);
});
