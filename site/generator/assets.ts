import {readFileSync} from "node:fs";
import {basename, dirname, extname, join} from "node:path";

export type Content = string | Uint8Array<ArrayBuffer>;

/** ページに置く画像。大きさが分かれば、読み込む前に場所を空けておける。 */
export type Image = {readonly url: string; readonly size: {readonly width: number; readonly height: number} | null};

/** CSS のコメント、@import、url(…) のどれか。 */
const CSS_REFERENCE = /\/\*[\s\S]*?\*\/|@import\b[^;]*|\burl\(\s*("[^"]*"|'[^']*'|[^)]*?)\s*\)/gi;

/**
 * JavaScript、CSS、フォント、画像を配る場所。
 * 内容のハッシュを名前に付ける。GitHub Pages は10分間キャッシュするので、名前が同じだと、公開した直後に新旧のファイルが混ざる。
 */
export class Assets {
	readonly #base: string;
	readonly #files = new Map<string, Content>();

	constructor(base: string) {
		this.#base = base;
	}

	get files(): ReadonlyMap<string, Content> {
		return this.#files;
	}

	/** ファイルを足し、ページから使う URL を返す。 */
	add(name: string, content: Content): string {
		const hash = new Bun.CryptoHasher("sha256").update(content).digest("hex").slice(0, 10);
		const extension = extname(name);
		const path = `assets/${basename(name, extension)}-${hash}${extension}`;
		this.#files.set(path, content);
		return this.#base + path;
	}

	/** CSS と、その中の `url("./…")` が指すファイルを足す。ほかの書き方では、読み込むファイルを配れないのでエラーにする。 */
	addStyle(path: string, name = basename(path)): string {
		const css = readFileSync(path, "utf8").replace(CSS_REFERENCE, (all: string, target?: string) => {
			if (all.startsWith("/*") || (target !== undefined && /^["']?(?:data:|#)/.test(target))) return all;
			const file = /^"(\.\/[^"]+)"$/.exec(target ?? "")?.[1];
			if (file === undefined) throw new Error(`${path}: CSS can load files only with url("./…"): ${all}`);
			return `url("${this.add(basename(file), new Uint8Array(readFileSync(join(dirname(path), file))))}")`;
		});
		return this.add(name, css);
	}

	addImage(path: string): Image {
		const content = new Uint8Array(readFileSync(path));
		return {url: this.add(basename(path), content), size: pngSize(content)};
	}
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** PNG の大きさ。ほかの形式なら null。 */
function pngSize(content: Uint8Array): Image["size"] {
	if (content.length < 24 || PNG_SIGNATURE.some((byte, i) => content[i] !== byte)) return null;
	const view = new DataView(content.buffer, content.byteOffset);
	return {width: view.getUint32(16), height: view.getUint32(20)};
}
