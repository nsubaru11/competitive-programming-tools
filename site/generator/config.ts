import {join} from "node:path";
import {Field} from "./field";
import {LANGUAGES, type Language} from "./messages";

/** 設定（YAML）、トップページの文章（top.md）、アイコン（icon.svg）を置くフォルダ。リポジトリのルートからのパス。 */
export const DATA = "site/data";

/** ボタンやフッターのリンク。href は、リポジトリのルートからのパスか URL で書く。 */
export type Link = {readonly label: string; readonly href: string};

/** サイト全体の設定（site.yaml）。 */
export type SiteInfo = {
	/** どのページの上にも出す名前。 */
	readonly name: string;
	/** トップページの見出しと、その下の説明。 */
	readonly heading: string;
	readonly description: string;
	/** 公開する URL。末尾は / にする。 */
	readonly url: string;
	/** GitHub のリポジトリの URL。 */
	readonly repository: string;
	readonly footer: readonly Link[];
	/** トップページの、説明と項目の一覧の間に置くツール。 */
	readonly app: App | null;
	/** 公開した後に、わざと消したページ。 */
	readonly removed: readonly RemovedPage[];
};

/** 公開した後に消したページの、サイトの中の場所と、消した理由。 */
export type RemovedPage = {readonly path: string; readonly reason: string};

/** ブラウザで動くツール。folder の page.html、style.css、main.ts をページに組み込む。data.ts があれば、ツールが読むデータも作る。 */
export type App = {
	readonly folder: string;
	/** 通信を許す、ほかのサイト。 */
	readonly connect: readonly string[];
};

/** 説明ページの表から作る索引。列は、見出しの名前で探す。 */
export type Index = {
	/** このフォルダの中の説明ページから集める。このフォルダへのリンクは、索引のページにつなぐ。 */
	readonly folder: string;
	/** ソースへのリンクがある列。リンク1つにつき、索引の1項目にする。 */
	readonly source: readonly string[];
	/** 説明ページへのリンクがある列。 */
	readonly guide: readonly string[];
	/** 項目の説明にする列。 */
	readonly summary: readonly string[];
};

/** 項目に添える画像。src は、リポジトリのルートからのパス。 */
export type ItemImage = {readonly src: string; readonly alt: string};

/** トップページに並べる項目（ツール、説明のまとまりなど）。 */
export type Item = {
	readonly id: string;
	readonly name: string;
	readonly kind: string;
	readonly summary: string;
	readonly image: ItemImage | null;
	/** 先頭のリンクを、目立つボタンにする。 */
	readonly links: readonly Link[];
	readonly app: App | null;
	readonly index: Index | null;
};

/** トップページで、見出しを付けて並べる項目のまとまり。 */
export type Section = {readonly title: string; readonly items: readonly Item[]};

/** 元の Markdown と、サイトの中の場所。source の * に当たる名前が、path の * に入る。 */
export type PageEntry = {readonly source: string; readonly path: string};

/** フォルダの中のすべての Markdown と、サイトの中の場所。except は、載せないファイルとフォルダ（folder からのパス）。 */
export type FolderEntry = {readonly folder: string; readonly path: string; readonly except: readonly string[]};

/** 項目1つ分の説明ページ。先頭が項目の説明で、残りはその下に並べる。 */
export type PageGroup = {readonly item: string; readonly lang: Language; readonly pages: readonly (PageEntry | FolderEntry)[]};

export type SiteConfig = {
	readonly info: SiteInfo;
	readonly sections: readonly Section[];
	readonly groups: readonly PageGroup[];
};

/** サイトの中の場所。書き方が違うだけの同じ場所や、サイトの外の場所を書けないようにする。 */
function readPath(field: Field, path: string): string {
	return path.split("/").every(name => /^(?!\.{1,2}$)[^\\?#%:]+$/.test(name)) ? path : field.fail("must be a plain path without empty, . or .. parts");
}

function readLink(field: Field): Link {
	const {label, href} = field.object(["label", "href"]);
	return {label: label.text(), href: href.text()};
}

function readRemoved(field: Field): RemovedPage {
	const {path, reason} = field.object(["path", "reason"]);
	if (!path.text().endsWith("/")) path.fail("must end with a slash");
	return {path: `${readPath(path, path.text().slice(0, -1))}/`, reason: reason.text()};
}

function readInfo(field: Field): SiteInfo {
	const {name, heading, description, url, repository, footer, app, removed} = field.object(["name", "heading", "description", "url", "repository", "footer"], ["app", "removed"]);
	if (!url.text().endsWith("/")) url.fail("must end with a slash");
	return {
		name: name.text(),
		heading: heading.text(),
		description: description.text(),
		url: url.text(),
		repository: repository.text(),
		footer: footer.list().map(readLink),
		app: app && readApp(app),
		removed: removed?.list().map(readRemoved) ?? [],
	};
}

function readImage(field: Field): ItemImage {
	const {src, alt} = field.object(["src", "alt"]);
	return {src: src.text(), alt: alt.text()};
}

function readApp(field: Field): App {
	const {folder, connect} = field.object(["folder"], ["connect"]);
	return {folder: folder.text(), connect: connect?.texts() ?? []};
}

function readIndex(field: Field): Index {
	const {folder, source, guide, summary} = field.object(["folder", "source", "guide", "summary"]);
	return {folder: folder.text(), source: source.texts(), guide: guide.texts(), summary: summary.texts()};
}

function readItem(field: Field): Item {
	const {id, name, kind, summary, links, image, app, index} = field.object(["id", "name", "kind", "summary", "links"], ["image", "app", "index"]);
	return {
		id: id.text().includes("/") ? id.fail("must not contain a slash") : readPath(id, id.text()),
		name: name.text(),
		kind: kind.text(),
		summary: summary.text(),
		image: image && readImage(image),
		links: links.list().map(readLink),
		app: app && readApp(app),
		index: index && readIndex(index),
	};
}

function readSection(field: Field): Section {
	const {title, items} = field.object(["title", "items"]);
	return {title: title.text(), items: items.list().map(readItem)};
}

function readPages(field: Field): PageEntry | FolderEntry {
	const {path, source, folder, except} = field.object(["path"], ["source", "folder", "except"]);
	if (!path.text().endsWith("/")) path.fail("must end with a slash");
	readPath(path, path.text().slice(0, -1));
	const stars = path.text().split("*").length - 1;
	if (folder && !source) return {folder: folder.text(), path: stars === 0 ? path.text() : path.fail("must not contain * with folder"), except: except?.texts() ?? []};
	if (source && !folder && !except) {
		if (stars > 1 || source.text().split("*").length - 1 !== stars) path.fail("must have the same number of * as source, at most one");
		return {source: source.text(), path: path.text()};
	}
	return field.fail("must have either source, or folder with optional except");
}

function readGroup(field: Field): PageGroup {
	const {item, lang, pages} = field.object(["item", "lang", "pages"]);
	const language = LANGUAGES.find(known => known === lang.text()) ?? lang.fail(`must be one of: ${LANGUAGES.join(", ")}`);
	return {
		item: item.text(),
		lang: language,
		pages: pages.list().length > 0 ? pages.list().map(readPages) : pages.fail("must have at least one page"),
	};
}

/** データのフォルダにある site.yaml、sections.yaml、pages.yaml を読む。 */
export async function readConfig(folder: string): Promise<SiteConfig> {
	const read = async (name: string): Promise<Field> => new Field(Bun.YAML.parse(await Bun.file(join(folder, name)).text()), name);
	const [info, sections, pages] = await Promise.all([read("site.yaml"), read("sections.yaml"), read("pages.yaml")]);
	const config = {info: readInfo(info), sections: sections.list().map(readSection), groups: pages.list().map(readGroup)};
	const ids = config.sections.flatMap(section => section.items).map(({id}) => id);
	const duplicated = ids.find((id, i) => ids.indexOf(id) !== i);
	if (duplicated !== undefined) sections.fail(`has more than one item with the same id: ${duplicated}`);
	return config;
}
