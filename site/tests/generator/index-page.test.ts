import {expect, test} from "bun:test";
import {build, FILES} from "./sample-site";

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
	expect([...page.matchAll(/<li><a class="name" href="([^"]*)">(.*?)<\/a><span>(.*?)<\/span><a class="source" href="([^"]*)"[^>]*>/g)].map(([, ...entry]) => entry)).toEqual([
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
