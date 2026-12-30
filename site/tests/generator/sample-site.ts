import {buildSite, type Site} from "../../generator/site";
import {createRepository, PNG} from "./repository-folder";

/** 仮のサイト。項目は、説明ページのある Hammer と、ブラウザで動く Clock の2つ。 */
export const FILES = {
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

/** 仮のサイトの changes のファイルだけを変えて、サイトを作る。 */
export async function build(changes: Readonly<Record<string, string | Buffer>> = {}): Promise<Site> {
	return buildSite(await createRepository({...FILES, ...changes}));
}
