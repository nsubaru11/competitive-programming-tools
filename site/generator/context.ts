import type {Assets} from "./assets";
import type {Frame} from "./layout";
import type {SiteLinks} from "./links";
import type {Repository} from "./repository";

/** ページを作るときに使う、サイト全体で共通のもの。 */
export type Context = {
	/** サイトの URL の先頭のパス。 */
	readonly base: string;
	readonly frame: Frame;
	readonly repository: Repository;
	readonly assets: Assets;
	readonly links: SiteLinks;
};

/** 出力する場所（`cp-toolkit/index.html` など）と、その中身。 */
export type OutputPage = readonly [path: string, content: string];
