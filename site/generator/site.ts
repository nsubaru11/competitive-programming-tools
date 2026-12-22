import {readFileSync} from "node:fs";
import {join} from "node:path";
import {appPage} from "./app-page";
import {Assets, type Content} from "./assets";
import {findBrokenLinks} from "./check-links";
import {readConfig} from "./config";
import type {Context} from "./context";
import {docsPages} from "./docs-page";
import {SiteLinks} from "./links";
import {expandPages} from "./pages";
import {Repository} from "./repository";
import {notFoundPage, topPage} from "./top-page";

export type SiteOptions = {
	/** リポジトリのルート。 */
	readonly root: string;
	/** 設定（YAML）、トップページの文章（top.md）、アイコン（icon.svg）を置くフォルダ。ルートからのパス。 */
	readonly data: string;
};

export type Site = {
	/** サイトの URL の先頭のパス。 */
	readonly base: string;
	/** 出力する場所（`cp-toolkit/index.html` など）と、その中身。 */
	readonly files: ReadonlyMap<string, Content>;
	/** リンク切れなど、公開の前に直すこと。 */
	readonly problems: readonly string[];
};

/** 設定と Markdown から、サイトのすべてのファイルを作る。書き出しは、呼び出し側が行う。 */
export async function buildSite({root, data}: SiteOptions): Promise<Site> {
	const {info, sections, groups} = await readConfig(join(root, data));
	const base = new URL(info.url).pathname;
	const notes = `${data}/top.md`;
	const tools = sections.flatMap(section => section.tools);
	const docs = groups.map(group => {
		const tool = tools.find(({id}) => id === group.tool);
		if (!tool) throw new Error(`pages.yaml refers to an unknown tool: ${group.tool}`);
		return {tool, group, pages: expandPages(group.pages, root)};
	});

	const repository = new Repository(root, info.repository);
	const assets = new Assets(base);
	const links = new SiteLinks(repository, assets, new Map([
		[notes, base],
		...tools.flatMap(({id, app}) => app ? [[app.folder, `${base}${id}/`] as const] : []),
		...docs.flatMap(({pages}) => pages).map(({source, path}) => [source, base + path] as const),
	]));
	const context: Context = {
		base,
		repository,
		assets,
		links,
		frame: {
			info,
			home: base,
			style: assets.add("style.css", readFileSync(join(import.meta.dir, "style.css"), "utf8")),
			icon: assets.add("icon.svg", repository.read(`${data}/icon.svg`)),
			footer: info.footer.map(({label, href}) => ({label, href: links.from("").link(href)})),
		},
	};

	const pages = [
		topPage(context, info, sections, notes),
		notFoundPage(context),
		...docs.flatMap(({tool, group, pages}) => docsPages(context, tool, group, pages)),
		...await Promise.all(tools.flatMap(tool => tool.app ? [appPage(context, tool, tool.app)] : [])),
	];
	const files = new Map<string, Content>([...pages, ...assets.files]);
	return {base, files, problems: [...links.problems, ...findBrokenLinks(files, base)]};
}
