import {readFileSync} from "node:fs";
import {join} from "node:path";
import {appPage} from "./app-page";
import {Assets, type Content} from "./assets";
import {findBrokenLinks} from "./check-links";
import {DATA, readConfig} from "./config";
import type {Context} from "./context";
import {docsPages, type ItemDocs} from "./docs-page";
import {indexPage} from "./index-page";
import {SiteLinks} from "./links";
import {renderDocument, type MarkdownDocument} from "./markdown";
import {expandPages} from "./pages";
import {Repository} from "./repository";
import {createSitemap, pageUrl, SITEMAP} from "./sitemap";
import {NOT_FOUND, notFoundPage, topPage} from "./top-page";

/** コードのフォントのライセンスの原文を置く場所。フォントと同じサイトから読めるようにする。 */
const FONT_LICENSE = "licenses/OFL-1.1.txt";

export type Site = {
	/** サイトの URL の先頭のパス。 */
	readonly base: string;
	/** 出力する場所（`cp-toolkit/index.html` など）と、その中身。 */
	readonly files: ReadonlyMap<string, Content>;
	/** リンク切れなど、公開の前に直すこと。 */
	readonly problems: readonly string[];
};

/** root のリポジトリにある設定と Markdown から、サイトのすべてのファイルを作る。書き出しは、呼び出し側が行う。 */
export async function buildSite(root: string): Promise<Site> {
	const {info, sections, groups} = await readConfig(join(root, DATA));
	const base = new URL(info.url).pathname;
	const notesPath = `${DATA}/top.md`;
	const items = sections.flatMap(section => section.items);
	const docs = groups.map(({item: id, lang, pages}) => {
		const item = items.find(known => known.id === id);
		if (!item) throw new Error(`pages.yaml refers to an unknown item: ${id}`);
		return {item, lang, pages: expandPages(pages, root)};
	});

	const repository = new Repository(root, info.repository);
	const assets = new Assets(base);
	const urls: readonly (readonly [source: string, url: string])[] = [
		[notesPath, base],
		...info.app ? [[info.app.folder, base] as const] : [],
		...items.flatMap(({id, app, index}) => [app, index].flatMap(page => page ? [[page.folder, `${base}${id}/`] as const] : [])),
		...docs.flatMap(({pages}) => pages).map(({source, path}) => [source, base + path] as const),
	];
	const links = new SiteLinks(repository, assets, new Map(urls));
	const context: Context = {
		base,
		repository,
		assets,
		links,
		frame: {
			info,
			home: base,
			style: assets.addStyle(join(import.meta.dir, "style.css")),
			icon: assets.add("icon.svg", repository.read(`${DATA}/icon.svg`)),
			fontLicense: base + FONT_LICENSE,
			footer: info.footer.map(({label, href}) => ({label, href: links.from("").link(href)})),
		},
	};

	const render = (source: string): MarkdownDocument => renderDocument(repository.read(source), links.from(source));
	const notes = render(notesPath);
	const itemDocs: readonly ItemDocs[] = docs.map(({item, lang, pages}) => ({
		item,
		lang,
		documents: pages.map(page => ({...page, url: base + page.path, document: render(page.source)})),
	}));

	const pages = [
		await topPage(context, info, sections, notes),
		notFoundPage(context),
		...itemDocs.flatMap(group => docsPages(context, group)),
		...items.flatMap(item => item.index ? [indexPage(context, item, item.index, itemDocs)] : []),
		...await Promise.all(items.flatMap(item => item.app ? [appPage(context, item, item.app)] : [])),
	];
	const documents = itemDocs.flatMap(group => group.documents);
	const paths = pages.map(([path]) => path);
	const files = new Map<string, Content>([
		...pages,
		...assets.files,
		[SITEMAP, createSitemap(paths.filter(path => path !== NOT_FOUND).map(path => pageUrl(path, info.url)))],
		[FONT_LICENSE, readFileSync(join(import.meta.dir, "../../LICENSES/OFL-1.1.txt"), "utf8")],
	]);
	return {
		base, files, problems: [
			...links.problems,
			...[{source: notesPath, document: notes}, ...documents].flatMap(({source, document}) => document.problems.map(problem => `${source}: ${problem}`)),
			// 題が無いと、一覧とタブに出す名前が空になる
			...documents.filter(({document}) => document.title.text === "").map(({source}) => `${source}: has no heading`),
			...paths.filter((path, i) => paths.indexOf(path) !== i).map(path => `${path}: more than one page has this path`),
			// リンクをつなぐページが1つに決まらない
			...[...Map.groupBy(urls, ([source]) => source)].filter(([, same]) => same.length > 1).map(([source, same]) => `${source}: is used for more than one page: ${same.map(([, url]) => url).join(", ")}`),
			...findBrokenLinks(files, info.url),
		]
	};
}
