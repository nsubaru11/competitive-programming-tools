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

test("説明ページの表から、名前の順に並べた索引のページを作る", async () => {
	const {files, problems} = await build({
		"site/data/sections.yaml": `${FILES["site/data/sections.yaml"]}
    - id: parts
      name: 部品の一覧
      kind: 一覧
      summary: すべての部品です。
      links: [{label: 開く, href: hammer}]
      index: {folder: hammer, source: [ソース], guide: [説明], summary: [用途]}
`,
		"hammer/README.md": `# Hammer

## 使い方

## 部品

| 部品               | ソース                                     | 用途             |
|--------------------|--------------------------------------------|------------------|
| Screw（未実装）    | [Screw](src/Screw.java)                    | ねじです。       |
| Nail               | [Nail](src/Nail.java)                      | 釘です。         |
| Bolt / Nut         | [Bolt](src/Bolt.java)、[Nut](src/Nut.java) | 組で使います。   |
| 箱                 | —                                          | ソースが無い行。 |
`,
		"hammer/docs/nail/README.md": `# 釘

| 部品  | 用途             | 説明                           | ソース                        |
|-------|------------------|--------------------------------|-------------------------------|
| Nail  | \`Hammer\` で打つ。 | [使い方](../../README.md#使い方) | [Nail](../../src/Nail.java)   |
| Pin   | 細い釘。         | —                              | [Pin](../../src/Pin.java)     |
| Screw | ねじの頭。       | —                              | [Screw](../../src/Screw.java) |
`,
		...Object.fromEntries(["Bolt", "Nail", "Nut", "Pin", "Screw"].map(name => [`hammer/src/${name}.java`, ""])),
	});
	expect(problems).toEqual([]);
	expect(String(files.get("index.html"))).toContain(`<a class="button primary" href="/tools/parts/">開く</a>`);
	const page = String(files.get("parts/index.html"));
	const source = "https://github.com/someone/tools/blob/main/hammer/src";
	expect([...page.matchAll(/<li><a class="name" href="([^"]*)">(.*?)<\/a><span>(.*?)<\/span><a class="source" href="([^"]*)">/g)].map(([, ...entry]) => entry)).toEqual([
		["/tools/hammer/#部品", "<code>Bolt</code>", "組で使います。", `${source}/Bolt.java`],
		// 説明ページのある表の行を選ぶ
		["/tools/hammer/#使い方", "<code>Nail</code>", "<code>Hammer</code> で打つ。", `${source}/Nail.java`],
		["/tools/hammer/#部品", "<code>Nut</code>", "組で使います。", `${source}/Nut.java`],
		// 題のすぐ下の表なら、ページの先頭を開く
		["/tools/hammer/nail/", "<code>Pin</code>", "細い釘。", `${source}/Pin.java`],
		// どちらにも説明ページが無ければ、先頭のページの表の行を選ぶ
		["/tools/hammer/#部品", "<code>Screw</code>（未実装）", "ねじです。", `${source}/Screw.java`],
	]);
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

test("data.ts が返した値を JSON のファイルにし、ページのスクリプトから読めるようにする", async () => {
	const {files, problems} = await build({
		"site/data/sections.yaml": FILES["site/data/sections.yaml"].replace(", connect: [https://api.example.com]", ""),
		"apps/clock/data.ts": `import {readdir} from "node:fs/promises";\nexport async function readData(root: string) { return {apps: await readdir(root + "/apps")}; }\n`,
	});
	expect(problems).toEqual([]);
	const clock = String(files.get("clock/index.html"));
	const data = / data-json="\/tools\/(assets\/clock-[0-9a-f]{10}\.json)"><\/script>/.exec(clock)?.[1];
	expect(files.get(data!)).toBe(`{"apps":["clock"]}`);
	expect(clock).toContain("connect-src &#x27;self&#x27;;");
});

test("data.ts が値を返さないことを、場所を付けて知らせる", async () => {
	for (const source of ["export const data = 1;\n", "export function readData() {}\n"]) {
		await expect(build({"apps/clock/data.ts": source})).rejects.toThrow("apps/clock/data.ts must export readData that returns a value");
	}
});

test("データも通信先も無いツールには、通信を許さない", async () => {
	const {files} = await build({"site/data/sections.yaml": FILES["site/data/sections.yaml"].replace(", connect: [https://api.example.com]", "")});
	expect(String(files.get("clock/index.html"))).not.toContain("connect-src");
});

test("無い見出しへのリンクを知らせる", async () => {
	const {problems} = await build({"hammer/docs/nail/README.md": "# 釘\n\n[戻る](../../README.md#none)\n"});
	expect(problems).toEqual(["hammer/nail/index.html: heading does not exist: /tools/hammer/#none"]);
});

test("同じ場所に作るページが重なったことを知らせる", async () => {
	const {problems} = await build({"site/data/pages.yaml": FILES["site/data/pages.yaml"].replace("path: hammer/*/", "path: hammer/")});
	expect(problems).toContain("hammer/index.html: more than one page has this path");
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
	await expect(build({"site/data/pages.yaml": FILES["site/data/pages.yaml"].replace("source: hammer/README.md", "source: hammer/README.md, folder: hammer")})).rejects.toThrow("pages.yaml[0].pages[0] must have either source, or folder with optional except");
});
