import {expect, test} from "bun:test";
import {Assets} from "../../generator/assets";
import {SiteLinks} from "../../generator/links";
import {Repository} from "../../generator/repository";
import {createRepository, PNG} from "./repository-folder";

const URL = "https://github.com/someone/tools";
const root = await createRepository({
	"README.md": "",
	"LICENSE": "",
	"a/README.md": "",
	"a/docs/日本語 の説明.md": "",
	"a/a.png": PNG,
});

function linksFrom(from: string): {link: (href: string) => string; image: (src: string) => ReturnType<ReturnType<SiteLinks["from"]>["image"]>; links: SiteLinks} {
	const links = new SiteLinks(new Repository(root, URL), new Assets("/tools/"), new Map([["a/README.md", "/tools/a/"]]));
	return {...links.from(from), links};
}

test("サイトにあるページへのリンクは、書き方にかかわらずサイトの中につなぐ", () => {
	const {link} = linksFrom("a/docs/日本語 の説明.md");
	expect(link("../README.md")).toBe("/tools/a/");
	expect(link("../README.md#使い方")).toBe("/tools/a/#使い方");
	expect(link(`${URL}/blob/main/a/README.md#%E4%BD%BF%E3%81%84%E6%96%B9`)).toBe("/tools/a/#使い方");
	expect(link("#見出し")).toBe("#見出し");
	expect(link("../README.md?a=1#b#c")).toBe("/tools/a/?a=1#b#c");
	expect(link("../README.md#100%25")).toBe("/tools/a/#100%25");
});

test("サイトに無いファイルとフォルダは、GitHub のページにつなぐ", () => {
	const {link, links} = linksFrom("a/README.md");
	expect(link("../LICENSE")).toBe(`${URL}/blob/main/LICENSE`);
	expect(link("docs/")).toBe(`${URL}/tree/main/a/docs`);
	expect(link("docs/日本語%20の説明.md#例")).toBe(`${URL}/blob/main/${encodeURI("a/docs/日本語 の説明.md")}#例`);
	expect(link("../LICENSE?plain=1#L3")).toBe(`${URL}/blob/main/LICENSE?plain=1#L3`);
	expect(links.problems).toEqual([]);
});

test("URL で書いたリンクは、サイトのページのほかは変えない", () => {
	const {link} = linksFrom("a/README.md");
	const raw = "https://raw.githubusercontent.com/someone/tools/main/LICENSE";
	expect(link(raw)).toBe(raw);
	expect(link(`${raw}?v=1`)).toBe(`${raw}?v=1`);
	expect(link("https://example.com/README.md")).toBe("https://example.com/README.md");
	expect(link("mailto:someone@example.com")).toBe("mailto:someone@example.com");
});

test("リポジトリの画像は配るファイルに加え、ほかのサイトの画像は読み込まない", () => {
	const {image} = linksFrom("a/README.md");
	expect(image("a.png")).toEqual({url: expect.stringMatching(/^\/tools\/assets\/a-[0-9a-f]{10}\.png$/), size: {width: 1, height: 1}});
	expect(image("https://example.com/a.png")).toBeNull();
});

test("無いファイルを指すリンクと画像を知らせる", () => {
	const {link, image, links} = linksFrom("a/README.md");
	link("none.md");
	link(`${URL}/blob/main/none.md`);
	image("none.png");
	expect(links.problems).toEqual([
		"a/README.md: link target does not exist: none.md",
		`a/README.md: link target does not exist: ${URL}/blob/main/none.md`,
		"a/README.md: link target does not exist: none.png",
	]);
});
