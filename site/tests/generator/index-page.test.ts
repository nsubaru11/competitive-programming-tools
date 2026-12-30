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
	expect(String(files.get("index.html"))).toContain(`<a class="button primary" href="/tools/parts/">開く<span class="for-reader">（部品の一覧）</span></a>`);
	const page = String(files.get("parts/index.html"));
	expect(page).toContain(`ソース<span class="for-reader">（Bolt）</span></a>`);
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

/** ソースの列がある表だけの索引を作り、項目ごとの名前とリンク先を読む。 */
async function entriesOf(table: string): Promise<readonly (readonly (string | undefined)[])[]> {
	const {files} = await build({
		"site/data/sections.yaml": `${FILES["site/data/sections.yaml"]}
    - {id: parts, name: 一覧, kind: 一覧, summary: 部品, links: [], index: {folder: hammer, source: [ソース], guide: [説明], summary: [用途]}}
`,
		"hammer/README.md": `# Hammer\n\n## 使い方\n\n${table}`,
		"hammer/A.java": "",
		"hammer/B.java": "",
	});
	return [...String(files.get("parts/index.html")).matchAll(/<a class="name" href="([^"]*)">(.*?)<\/a><span>(.*?)<\/span>/g)].map(([, ...entry]) => entry);
}

test("属性の順にかかわらず表を読み、元のページの見出しへのリンクを保つ", async () => {
	const table = `<h2 class="s">部品</h2>\n\n<table><tr><th>部品</th><th>ソース</th><th>用途</th><th>説明</th></tr>
<tr><td>A</td><td><a class="x" href="A.java">A</a></td><td><a class="y" href="#使い方">例</a></td><td></td></tr>
<tr><td>B</td><td><a href="B.java">B</a></td><td>b</td><td><a href="#使い方">説明</a></td></tr></table>\n`;
	expect(await entriesOf(table)).toEqual([
		["/tools/hammer/#部品", "<code>A</code>", `<a class="y" href="/tools/hammer/#使い方">例</a>`],
		["/tools/hammer/#使い方", "<code>B</code>", "b"],
	]);
});

test("ソースが複数ある行の注記を、名前ごとに付ける", async () => {
	const table = (names: string): string => `| 部品 | ソース | 用途 |\n|---|---|---|\n| ${names} | [A](A.java)、[B](B.java) | 組 |\n`;
	expect((await entriesOf(table("A（未実装） / B"))).map(([, name]) => name)).toEqual(["<code>A</code>（未実装）", "<code>B</code>"]);
	expect((await entriesOf(table("A と B"))).map(([, name]) => name)).toEqual(["<code>A</code>", "<code>B</code>"]);
	const plain = "| 種類 | 説明 |\n|---|---|\n| 配列（1 次元） | ソースの列が無い表 |\n\n";
	expect(await entriesOf(plain + table("A / B"))).toHaveLength(2);
	await expect(entriesOf(table("A と B（未実装）"))).rejects.toThrow("index cannot tell which source has the note");
});
