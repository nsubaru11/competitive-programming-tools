import {expect, test} from "bun:test";
import {buildSite, type Site} from "../../generator/site";
import {createRepository, PNG} from "./repository-folder";

const FILES = {
	"site/data/site.yaml": `
name: Tools
heading: 道具
description: 道具を並べたサイトです。
url: https://someone.github.io/tools/
repository: https://github.com/someone/tools
footer:
  - {label: 補足, href: site/data/top.md#補足}
`,
	"site/data/sections.yaml": `
- title: 道具
  items:
    - id: hammer
      name: Hammer
      kind: 手
      summary: 釘を打ちます。
      image: {src: hammer/a.png, alt: 金づち}
      links: [{label: 使い方, href: hammer/README.md#使い方}]
    - id: clock
      name: Clock
      kind: Web
      summary: 時刻を表示します。
      links: [{label: 開く, href: apps/clock}]
      app: {folder: apps/clock, connect: [https://api.example.com]}
`,
	"site/data/pages.yaml": `
- item: hammer
  lang: ja
  pages:
    - {source: hammer/README.md, path: hammer/}
    - {source: hammer/docs/*/README.md, path: hammer/*/}
`,
	"site/data/top.md": "## 補足\n\n[Hammer](../../hammer/README.md) と [Clock](../../apps/clock) です。\n",
	"site/data/icon.svg": "<svg/>",
	"hammer/README.md": "# Hammer <1>\n\n## 使い方\n\n[釘](docs/nail/README.md)\n",
	"hammer/docs/nail/README.md": "# 釘\n\n[戻る](../../README.md#使い方)\n",
	"hammer/a.png": PNG,
	"apps/clock/page.html": `<main id="main"><p id="time"></p></main>\n`,
	"apps/clock/style.css": "p { color: red; }",
	"apps/clock/main.ts": `const text: string = "now"; document.querySelector("#time")!.textContent = text;`,
};

async function build(changes: Readonly<Record<string, string>> = {}): Promise<Site> {
	return buildSite({root: await createRepository({...FILES, ...changes}), data: "site/data"});
}

test("設定と Markdown から、すべてのページを作る", async () => {
	const {base, files, problems} = await build();
	expect(problems).toEqual([]);
	expect(base).toBe("/tools/");
	expect([...files.keys()].filter(path => path.endsWith(".html"))).toEqual(["index.html", "404.html", "hammer/index.html", "hammer/nail/index.html", "clock/index.html"]);

	const top = String(files.get("index.html"));
	expect(top).toContain(`<a class="button primary" href="/tools/hammer/#使い方">使い方</a>`);
	expect(top).toContain(`<a href="/tools/clock/">Clock</a>`);
	expect(top).toContain(`<a href="/tools/#補足">補足</a>`);

	const nail = String(files.get("hammer/nail/index.html"));
	expect(nail).toContain("<title>釘 - Hammer - Tools</title>");
	expect(nail).toContain(`<a href="/tools/hammer/nail/" aria-current="page">釘</a>`);
});

test("画像を省いた項目は、文字だけのカードにする", async () => {
	const {files} = await build();
	const cards = String(files.get("index.html")).split(`<article class="card">`).slice(1);
	expect(cards.map(card => card.includes("<img"))).toEqual([true, false]);
	expect(cards[1]).toStartWith("\n<div>\n<h3>Clock <small>Web</small></h3>");
});

test("ブラウザで動くツールのページだけが、スクリプトを読み込み、決めた相手とだけ通信できる", async () => {
	const {files} = await build();
	const clock = String(files.get("clock/index.html"));
	const script = /<script type="module" src="\/tools\/(assets\/clock-[0-9a-f]{10}\.js)"><\/script>/.exec(clock)?.[1];
	expect(files.get(script!)).toContain("querySelector");
	expect(clock).toMatch(/<link rel="stylesheet" href="\/tools\/assets\/clock-[0-9a-f]{10}\.css">/);
	expect(clock).toContain("connect-src https://api.example.com;");
	expect(clock).toContain(`<p id="time"></p>`);

	const hammer = String(files.get("hammer/index.html"));
	expect(hammer).not.toContain("<script");
	expect(hammer).not.toContain("script-src");
});

test("無い見出しへのリンクを知らせる", async () => {
	const {problems} = await build({"hammer/docs/nail/README.md": "# 釘\n\n[戻る](../../README.md#none)\n"});
	expect(problems).toEqual(["hammer/nail/index.html: heading does not exist: /tools/hammer/#none"]);
});

test("設定の書き間違いを、場所を付けて知らせる", async () => {
	const sections = FILES["site/data/sections.yaml"];
	await expect(build({"site/data/sections.yaml": sections.replace("kind: 手", "type: 手")})).rejects.toThrow("sections.yaml[0].items[0] has unknown keys: type");
	await expect(build({"site/data/sections.yaml": sections.replace("name: Clock", "name: 1")})).rejects.toThrow("sections.yaml[0].items[1].name must be a non-empty string");
	await expect(build({"site/data/pages.yaml": FILES["site/data/pages.yaml"].replace("lang: ja", "lang: fr")})).rejects.toThrow("pages.yaml[0].lang must be one of: ja");
	await expect(build({"site/data/pages.yaml": FILES["site/data/pages.yaml"].replace("item: hammer", "item: saw")})).rejects.toThrow("pages.yaml refers to an unknown item: saw");
	await expect(build({"site/data/site.yaml": FILES["site/data/site.yaml"].replace("io/tools/", "io/tools")})).rejects.toThrow("site.yaml.url must end with a slash");
});
