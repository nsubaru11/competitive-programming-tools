import {join} from "node:path";
import {isPlainObject} from "@cp-tools/shared";
import {LANGUAGES, type Language} from "./messages";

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
};

/** ブラウザで動くツール。folder の page.html、style.css、main.ts からページを作る。 */
export type App = {
	readonly folder: string;
	/** 通信を許す相手。 */
	readonly connect: readonly string[];
};

export type Tool = {
	readonly id: string;
	readonly name: string;
	readonly kind: string;
	readonly summary: string;
	readonly image: {readonly src: string; readonly alt: string};
	/** 先頭のリンクを、目立つボタンにする。 */
	readonly links: readonly Link[];
	readonly app: App | null;
};

/** トップページで、見出しを付けて並べるツールのまとまり。 */
export type ToolSection = {readonly title: string; readonly tools: readonly Tool[]};

/** 元の Markdown と、サイトの中の場所。source の * に当たる名前が、path の * に入る。 */
export type PageEntry = {readonly source: string; readonly path: string};

/** ツール1つ分の説明ページ。先頭がツールの説明で、残りはその下に並べる。 */
export type PageGroup = {readonly tool: string; readonly lang: Language; readonly pages: readonly PageEntry[]};

export type SiteConfig = {
	readonly info: SiteInfo;
	readonly sections: readonly ToolSection[];
	readonly groups: readonly PageGroup[];
};

/** 設定の中の1か所。形が違えば、場所を示すエラーにする。 */
class Field {
	readonly #value: unknown;
	readonly #where: string;

	constructor(value: unknown, where: string) {
		this.#value = value;
		this.#where = where;
	}

	text(): string {
		return typeof this.#value === "string" && this.#value !== "" ? this.#value : this.fail("must be a non-empty string");
	}

	list(): readonly Field[] {
		if (!Array.isArray(this.#value)) return this.fail("must be a list");
		return this.#value.map((value, i) => new Field(value, `${this.#where}[${i}]`));
	}

	/** 書き間違いを見逃さないように、足りない項目だけでなく、知らない項目もエラーにする。 */
	object<K extends string, O extends string = never>(required: readonly K[], optional: readonly O[] = []): Record<K, Field> & Record<O, Field | null> {
		const value = this.#value;
		if (!isPlainObject(value)) return this.fail("must be a map");
		const unknown = Object.keys(value).filter(key => ![...required, ...optional].some(known => known === key));
		if (unknown.length > 0) this.fail(`has unknown keys: ${unknown.join(", ")}`);
		return Object.fromEntries([
			...required.map(key => [key, new Field(value[key], `${this.#where}.${key}`)]),
			...optional.map(key => [key, key in value ? new Field(value[key], `${this.#where}.${key}`) : null]),
		]) as Record<K, Field> & Record<O, Field | null>;
	}

	fail(message: string): never {
		throw new Error(`${this.#where} ${message}`);
	}
}

function readLink(field: Field): Link {
	const {label, href} = field.object(["label", "href"]);
	return {label: label.text(), href: href.text()};
}

function readInfo(field: Field): SiteInfo {
	const {name, heading, description, url, repository, footer} = field.object(["name", "heading", "description", "url", "repository", "footer"]);
	if (!url.text().endsWith("/")) url.fail("must end with a slash");
	return {
		name: name.text(),
		heading: heading.text(),
		description: description.text(),
		url: url.text(),
		repository: repository.text(),
		footer: footer.list().map(readLink),
	};
}

function readTool(field: Field): Tool {
	const {id, name, kind, summary, image, links, app} = field.object(["id", "name", "kind", "summary", "image", "links"], ["app"]);
	const {src, alt} = image.object(["src", "alt"]);
	const appFields = app?.object(["folder", "connect"]);
	return {
		id: id.text(),
		name: name.text(),
		kind: kind.text(),
		summary: summary.text(),
		image: {src: src.text(), alt: alt.text()},
		links: links.list().map(readLink),
		app: appFields ? {folder: appFields.folder.text(), connect: appFields.connect.list().map(origin => origin.text())} : null,
	};
}

function readSection(field: Field): ToolSection {
	const {title, tools} = field.object(["title", "tools"]);
	return {title: title.text(), tools: tools.list().map(readTool)};
}

function readGroup(field: Field): PageGroup {
	const {tool, lang, pages} = field.object(["tool", "lang", "pages"]);
	const language = LANGUAGES.find(known => known === lang.text()) ?? lang.fail(`must be one of: ${LANGUAGES.join(", ")}`);
	return {
		tool: tool.text(),
		lang: language,
		pages: pages.list().map(page => {
			const {source, path} = page.object(["source", "path"]);
			if (!path.text().endsWith("/")) path.fail("must end with a slash");
			return {source: source.text(), path: path.text()};
		}),
	};
}

/** データのフォルダにある site.yaml、tools.yaml、pages.yaml を読む。 */
export async function readConfig(folder: string): Promise<SiteConfig> {
	const read = async (name: string): Promise<Field> => new Field(Bun.YAML.parse(await Bun.file(join(folder, name)).text()), name);
	const [info, tools, pages] = await Promise.all([read("site.yaml"), read("tools.yaml"), read("pages.yaml")]);
	return {info: readInfo(info), sections: tools.list().map(readSection), groups: pages.list().map(readGroup)};
}
