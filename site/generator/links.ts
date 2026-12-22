import type {Assets} from "./assets";
import type {LinkResolver} from "./markdown";
import type {Repository} from "./repository";

/** 文書のリンクを、サイトのページか、GitHub の URL に直す。 */
export class SiteLinks {
	readonly #repository: Repository;
	readonly #assets: Assets;
	readonly #urls: ReadonlyMap<string, string>;
	readonly #problems = new Set<string>();

	/** urls は、リポジトリの中の場所と、そこから作ったページの URL の対応。 */
	constructor(repository: Repository, assets: Assets, urls: ReadonlyMap<string, string>) {
		this.#repository = repository;
		this.#assets = assets;
		this.#urls = urls;
	}

	/** 指している先が見つからなかったリンク。 */
	get problems(): readonly string[] {
		return [...this.#problems];
	}

	/** from は、リンクを書いた文書の場所。 */
	from(from: string): LinkResolver {
		return {
			link: href => this.#link(href, from),
			image: src => {
				const location = this.#repository.locate(src, from);
				if (!location) return null;
				if (this.#repository.exists(location.path)) return this.#assets.addImage(this.#repository.pathOf(location.path));
				this.#report(from, src);
				return null;
			},
		};
	}

	#link(href: string, from: string): string {
		if (href.startsWith("#")) return href;
		const location = this.#repository.locate(href, from);
		if (!location) return href;
		const url = this.#urls.get(location.path);
		if (url !== undefined) return location.fragment === "" ? url : `${url}#${location.fragment}`;
		if (!this.#repository.exists(location.path)) {
			this.#report(from, href);
			return href;
		}
		// URL で書いてあるリンクは変えない。UserScript は、raw の URL を開いたときだけインストールの画面になる
		return href.includes("://") ? href : this.#repository.urlOf(location);
	}

	#report(from: string, target: string): void {
		this.#problems.add(`${from}: link target does not exist: ${target}`);
	}
}
