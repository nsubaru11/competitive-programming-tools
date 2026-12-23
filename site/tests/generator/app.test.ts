import {expect, test} from "bun:test";
import {build, FILES} from "./sample-site";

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
	expect(clock).toContain(`<link rel="preload" href="/tools/${data}" as="fetch" crossorigin>`);
	expect(clock).toContain("connect-src &#x27;self&#x27;;");
});

test("data.ts が JSON にできる値を返さないことを、場所を付けて知らせる", async () => {
	for (const source of ["export const data = 1;\n", "export function readData() {}\n", "export const readData = () => Date;\n"]) {
		await expect(build({"apps/clock/data.ts": source})).rejects.toThrow("apps/clock/data.ts must export readData that returns a JSON value");
	}
});

test("データも通信先も無いツールには、通信を許さない", async () => {
	const {files} = await build({"site/data/sections.yaml": FILES["site/data/sections.yaml"].replace(", connect: [https://api.example.com]", "")});
	expect(String(files.get("clock/index.html"))).not.toContain("connect-src");
});

test("トップページのツールを、説明と項目の一覧の間に置き、フォルダへのリンクをトップページにつなぐ", async () => {
	const {files, problems} = await build({
		"site/data/site.yaml": `${FILES["site/data/site.yaml"]}app: {folder: apps/search}\n`,
		"apps/search/page.html": `<div id="search"></div>\n`,
		"apps/search/style.css": "",
		"apps/search/main.ts": `document.querySelector("#search")!.textContent = "ready";`,
		"hammer/README.md": "# Hammer\n\n## 使い方\n\n[探す](../apps/search)\n",
	});
	expect(problems).toEqual([]);
	const top = String(files.get("index.html"));
	expect(top).toContain(`<p class="lead">道具を並べたサイトです。</p>\n<div id="search"></div>\n<section>\n<h2>道具</h2>`);
	expect(top).toMatch(/<script type="module" src="\/tools\/assets\/search-[0-9a-f]{10}\.js"><\/script>/);
	expect(String(files.get("hammer/index.html"))).toContain(`<a href="/tools/">探す</a>`);
});
