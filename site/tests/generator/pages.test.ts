import {expect, test} from "bun:test";
import {expandPages} from "../../generator/pages";
import {createRepository} from "./repository-folder";

const root = await createRepository({
	"tool/README.md": "",
	"tool/docs/b/README.md": "",
	"tool/docs/a/README.md": "",
	"tool/docs/a/README.en.md": "",
	"docs/README.md": "",
	"docs/tree/README.md": "",
	"docs/tree/BTreeGuide.md": "",
	"docs/tree/draft/README.md": "",
	"docs/Notes.md": "",
	"docs/Template.md": "",
	"docs/tree/figure.txt": "",
	"empty/Notes.md": "",
});

test("* を使った項目を、当てはまるファイルごとのページに分ける", () => {
	const pages = expandPages([{source: "tool/README.md", path: "tool/"}, {source: "tool/docs/*/README.md", path: "tool/*/"}], root);
	expect(pages).toEqual([
		{source: "tool/README.md", path: "tool/", matched: false},
		{source: "tool/docs/a/README.md", path: "tool/a/", matched: true},
		{source: "tool/docs/b/README.md", path: "tool/b/", matched: true},
	]);
});

test("* に当てはまるファイルが無ければ、エラーにする", () => {
	expect(() => expandPages([{source: "none/*/README.md", path: "none/*/"}], root)).toThrow("No file matches none/*/README.md");
});

test("フォルダの Markdown を、except に書いたものを除き、同じ階層のページにする", () => {
	const pages = expandPages([{folder: "docs", path: "guide/", except: ["Template.md", "tree/draft"]}], root);
	expect(pages).toEqual([
		{source: "docs/README.md", path: "guide/", matched: true},
		{source: "docs/Notes.md", path: "guide/Notes/", matched: true},
		{source: "docs/tree/README.md", path: "guide/tree/", matched: true},
		{source: "docs/tree/BTreeGuide.md", path: "guide/tree/BTreeGuide/", matched: true},
	]);
});

test("except は、同じ場所を指していれば、書き方にかかわらず除く", () => {
	const sources = (except: string): readonly string[] => expandPages([{folder: "docs", path: "guide/", except: [except]}], root).map(page => page.source);
	const expected = sources("tree/draft");
	expect(expected).not.toContain("docs/tree/draft/README.md");
	for (const except of ["tree/draft/", "./tree/draft", "tree\\draft", "tree\\draft\\README.md"]) expect(sources(except)).toEqual(expected);
});

test("except に書いたものと、フォルダの README.md が無ければ、エラーにする", () => {
	expect(() => expandPages([{folder: "docs", path: "guide/", except: ["Templete.md"]}], root)).toThrow("except of docs matches no Markdown file: Templete.md");
	expect(() => expandPages([{folder: "empty", path: "empty/", except: []}], root)).toThrow("empty/README.md does not exist");
});
