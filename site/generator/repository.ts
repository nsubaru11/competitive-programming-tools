import {existsSync, readFileSync, statSync} from "node:fs";
import {join, posix} from "node:path";

/** 公開中の状態を置くブランチ。文書は、このブランチのファイルを指す。 */
const BRANCH = "main";

/** リポジトリの中の場所。path はルートからのパスで、フォルダも末尾に / を付けない。 */
export type Location = {readonly path: string; readonly fragment: string};

function decode(value: string): string {
	try {
		return decodeURIComponent(value);
	} catch {
		return value;
	}
}

/** サイトの元になるリポジトリ。文書に書かれたリンクと、ファイルの場所を対応させる。 */
export class Repository {
	readonly #root: string;
	readonly #url: string;
	/** このリポジトリのファイルを指す、GitHub の URL の先頭。 */
	readonly #prefixes: readonly string[];

	constructor(root: string, url: string) {
		this.#root = root;
		this.#url = url;
		this.#prefixes = [
			`${url}/blob/${BRANCH}/`,
			`${url}/tree/${BRANCH}/`,
			`${url.replace("https://github.com/", "https://raw.githubusercontent.com/")}/${BRANCH}/`,
		];
	}

	/** from の文書に書かれたリンクが指す、リポジトリの中の場所。ほかのサイトなら null。 */
	locate(href: string, from: string): Location | null {
		const prefix = this.#prefixes.find(known => href.startsWith(known));
		if (prefix === undefined && /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(href)) return null;
		const [path = "", fragment = ""] = (prefix === undefined ? href : href.slice(prefix.length)).split("#", 2);
		const base = prefix === undefined ? posix.dirname(from) : "";
		const target = path === "" && prefix === undefined ? from : posix.join(base, decode(path));
		return {path: target.replace(/\/$/, ""), fragment: decode(fragment)};
	}

	pathOf(path: string): string {
		return join(this.#root, path);
	}

	read(path: string): string {
		return readFileSync(this.pathOf(path), "utf8");
	}

	exists(path: string): boolean {
		return !path.startsWith("..") && existsSync(this.pathOf(path));
	}

	/** GitHub でファイルかフォルダを見る URL。 */
	urlOf({path, fragment}: Location): string {
		const kind = statSync(this.pathOf(path)).isDirectory() ? "tree" : "blob";
		return `${this.#url}/${kind}/${BRANCH}/${encodeURI(path)}${fragment === "" ? "" : `#${fragment}`}`;
	}
}
