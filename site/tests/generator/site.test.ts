import {expect, test} from "bun:test";
import {build, FILES} from "./sample-site";

test("設定と Markdown から、すべてのページを作る", async () => {
	const {base, files, problems} = await build();
	expect(problems).toEqual([]);
	expect(base).toBe("/tools/");
	expect([...files.keys()].filter(path => path.endsWith(".html"))).toEqual(["index.html", "404.html", "hammer/index.html", "hammer/nail/index.html", "clock/index.html"]);

	const top = String(files.get("index.html"));
	expect(top).not.toContain("<script");
	expect(top).toContain(`<a class="button primary" href="/tools/hammer/#使い方">使い方<span class="for-reader">（Hammer）</span></a>`);
	expect(top).toContain(`<a href="/tools/clock/">Clock</a>`);
	expect(top).toContain(`<a href="/tools/#補足">補足</a>`);

	const nail = String(files.get("hammer/nail/index.html"));
	expect(nail).toContain("<title>釘 - Hammer - Tools</title>");
	expect(nail).toContain(`<a href="/tools/hammer/nail/" aria-current="page">釘</a>`);
});

test("題、正規の URL、共有したときの情報を、ページごとに書く", async () => {
	const {files} = await build({"hammer/docs/nail/README.md": "# 釘\n\n> \"長い\" 釘を打ちます。\n"});
	const top = String(files.get("index.html"));
	expect(top).toContain("<title>道具 - Tools</title>");
	expect(top).toContain(`<link rel="canonical" href="https://someone.github.io/tools/">`);

	const hammer = String(files.get("hammer/index.html"));
	expect(hammer).toContain(`<meta name="description" content="釘を打ちます。">`);
	expect(hammer).toContain(`<meta property="og:title" content="Hammer">`);
	expect(hammer).toMatch(/<meta property="og:image" content="https:\/\/someone\.github\.io\/tools\/assets\/a-[0-9a-f]{10}\.png">\n<meta property="og:image:alt" content="金づち">/);

	const nail = String(files.get("hammer/nail/index.html"));
	expect(nail).toContain(`<link rel="canonical" href="https://someone.github.io/tools/hammer/nail/">`);
	expect(nail).toContain(`<meta property="og:description" content="&quot;長い&quot; 釘を打ちます。">`);
	expect(nail).not.toContain("og:image");
	expect(String(files.get("clock/index.html"))).toContain(`<meta property="og:url" content="https://someone.github.io/tools/clock/">`);
	// 404 のページは、無い URL のすべてで表示される
	expect(String(files.get("404.html"))).not.toMatch(/canonical|og:/);
});

test("ほかのサイトへのリンクだけを、新しいタブで開く", async () => {
	const {files} = await build({"hammer/docs/nail/README.md": "# 釘\n\n[外](https://example.com/) [内](../../README.md) [内の URL](https://someone.github.io/tools/clock/) [メール](mailto:a@example.com)\n"});
	const opened = [...String(files.get("hammer/nail/index.html")).matchAll(/<a [^>]*href="([^"]*)" target="_blank" rel="noopener">/g)].map(([, url]) => url);
	expect(opened).toEqual(["https://github.com/someone/tools", "https://example.com/"]);
});

test("コードのフォントを、サイトのファイルとして配る", async () => {
	const {base, files} = await build();
	const style = String([...files].find(([path]) => path.startsWith("assets/style-"))?.[1]);
	const fonts = [...style.matchAll(/url\("([^"]+)"\)/g)].map(([, url]) => url!);
	expect(fonts).toEqual([expect.stringMatching(/^\/tools\/assets\/jetbrains-mono-latin-400-normal-[0-9a-f]{10}\.woff2$/)]);
	expect(files.has(fonts[0]!.slice(base.length))).toBe(true);
	expect(String(files.get("index.html"))).toContain("; font-src &#x27;self&#x27;;");
	// フォントを配るサイトから、ライセンスの原文も読める
	expect(files.get("licenses/OFL-1.1.txt")).toContain("SIL OPEN FONT LICENSE Version 1.1");
	expect(String(files.get("hammer/nail/index.html"))).toContain(`<a href="/tools/licenses/OFL-1.1.txt">フォントのライセンス</a>`);
});

test("フォルダの文書を、入れ子の一覧と、途中の階層を含む道のりでつなぐ", async () => {
	const {files, problems} = await build({
		"site/data/pages.yaml": "- item: hammer\n  lang: ja\n  pages:\n    - {folder: hammer, path: hammer/, except: [draft.md]}\n",
		"hammer/README.md": "# Hammer\n\n[釘](docs/README.md)\n\n## 使い方\n",
		"hammer/docs/README.md": "# 釘\n\n[長い釘](long.md)\n",
		"hammer/docs/long.md": "# 長い釘\n",
		"hammer/docs/nail/README.md": "# 短い釘\n",
		"hammer/draft.md": "題の無い下書き\n",
	});
	expect(problems).toEqual([]);
	const long = String(files.get("hammer/docs/long/index.html"));
	expect(long).toContain("<title>長い釘 - 釘 - Hammer - Tools</title>");
	expect(long).toContain(`<li><a href="/tools/hammer/docs/">釘</a></li>\n<li><span aria-current="page">長い釘</span></li>`);
	expect(long).toContain(`<li><a href="/tools/hammer/docs/">釘</a>\n<ul>\n<li><a href="/tools/hammer/docs/long/" aria-current="page">長い釘</a></li>\n<li><a href="/tools/hammer/docs/nail/">短い釘</a></li>\n</ul>\n</li>`);
	// 下の階層は、見ているページの道のりにあるものだけを開く
	expect(String(files.get("hammer/index.html"))).not.toContain("長い釘");
});

test("画面の幅に合わせて一方だけを出せるように、一覧を、畳めるものと開いたままのものの両方で書く", async () => {
	const {files} = await build();
	const nail = String(files.get("hammer/nail/index.html"));
	const folded = /<details class="side pages">\n<summary>(.*?)<\/summary>\n<nav aria-label="\1">\n([\s\S]*?)<\/nav>\n<\/details>/.exec(nail)!;
	const wide = /<nav class="side wide pages" aria-label="(.*?)">\n<h2>\1<\/h2>\n([\s\S]*?)<\/nav>/.exec(nail)!;
	expect(wide.slice(1)).toEqual(folded.slice(1));
});

test("画像を省いた項目は、文字だけのカードにする", async () => {
	const {files} = await build();
	const cards = String(files.get("index.html")).split(`<article class="card">`).slice(1);
	expect(cards.map(card => card.includes("<img"))).toEqual([true, false]);
	expect(cards[1]).toStartWith("\n<div>\n<h3>Clock <small>Web</small></h3>");
});

test("無い見出しへのリンクを知らせる", async () => {
	const {problems} = await build({"hammer/docs/nail/README.md": "# 釘\n\n[戻る](../../README.md#none)\n"});
	expect(problems).toEqual(["hammer/nail/index.html: heading does not exist: /tools/hammer/#none"]);
});

test("同じ場所に作るページが重なったことを知らせる", async () => {
	const {problems} = await build({"site/data/pages.yaml": `${FILES["site/data/pages.yaml"]}    - {source: site/data/top.md, path: hammer/nail/}\n`});
	expect(problems).toContain("hammer/nail/index.html: more than one page has this path");
});

test("変換できない数式と、題の無い説明ページを、場所を付けて知らせる", async () => {
	const {problems} = await build({"hammer/docs/nail/README.md": "$\\nail$\n"});
	expect(problems).toEqual([
		"hammer/docs/nail/README.md: formula cannot be converted: $\\nail$ (\\nail is not supported)",
		"hammer/docs/nail/README.md: has no heading",
	]);
});

test("設定の書き間違いを、場所を付けて知らせる", async () => {
	const sections = FILES["site/data/sections.yaml"];
	await expect(build({"site/data/sections.yaml": sections.replace("kind: 手", "type: 手")})).rejects.toThrow("sections.yaml[0].items[0] has unknown keys: type");
	await expect(build({"site/data/sections.yaml": sections.replace("name: Clock", "name: 1")})).rejects.toThrow("sections.yaml[0].items[1].name must be a non-empty string");
	await expect(build({"site/data/pages.yaml": FILES["site/data/pages.yaml"].replace("lang: ja", "lang: fr")})).rejects.toThrow("pages.yaml[0].lang must be one of: ja");
	await expect(build({"site/data/pages.yaml": FILES["site/data/pages.yaml"].replace("item: hammer", "item: saw")})).rejects.toThrow("pages.yaml refers to an unknown item: saw");
	await expect(build({"site/data/site.yaml": FILES["site/data/site.yaml"].replace("io/tools/", "io/tools")})).rejects.toThrow("site.yaml.url must end with a slash");
	await expect(build({"site/data/site.yaml": `${FILES["site/data/site.yaml"]}removed: [{path: hammer/old, reason: 改名}]\n`})).rejects.toThrow("site.yaml.removed[0].path must end with a slash");
	await expect(build({"site/data/pages.yaml": FILES["site/data/pages.yaml"].replace("source: hammer/README.md", "source: hammer/README.md, folder: hammer")})).rejects.toThrow("pages.yaml[0].pages[0] must have either source, or folder with optional except");
});

test("サイトの外や、同じ場所の別の書き方になるパスを、読み込むときに止める", async () => {
	const pages = FILES["site/data/pages.yaml"];
	for (const path of ["a/../hammer/", "../hammer/", "./hammer/", "/hammer/", "hammer//"]) {
		await expect(build({"site/data/pages.yaml": pages.replace("path: hammer/}", `path: ${path}}`)})).rejects.toThrow("pages.yaml[0].pages[0].path must be a plain path");
	}
	await expect(build({"site/data/sections.yaml": FILES["site/data/sections.yaml"].replace("id: clock", "id: ../clock")})).rejects.toThrow("sections.yaml[0].items[1].id must not contain a slash");
});

test("設定の重なり、空の組、* の数の違いを知らせる", async () => {
	const pages = FILES["site/data/pages.yaml"];
	const sections = FILES["site/data/sections.yaml"];
	await expect(build({"site/data/sections.yaml": sections.replace("id: clock", "id: hammer")})).rejects.toThrow("sections.yaml has more than one item with the same id: hammer");
	await expect(build({"site/data/pages.yaml": "- {item: hammer, lang: ja, pages: []}\n"})).rejects.toThrow("pages.yaml[0].pages must have at least one page");
	await expect(build({"site/data/pages.yaml": pages.replace("path: hammer/*/", "path: hammer/a/")})).rejects.toThrow("pages.yaml[0].pages[1].path must have the same number of * as source");
	const {problems} = await build({"site/data/pages.yaml": `${pages}    - {source: hammer/README.md, path: hammer/copy/}\n`});
	expect(problems).toContain("hammer/README.md: is used for more than one page: /tools/hammer/, /tools/hammer/copy/");
	expect((await build({"site/data/pages.yaml": "[]\n", "site/data/sections.yaml": sections.replace("README.md#使い方", "README.md"), "site/data/top.md": "## 補足\n"})).problems).toEqual([]);
});
