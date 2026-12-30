import type {Assets} from "./assets";
import type {ItemImage} from "./config";
import type {Frame} from "./layout";
import type {SiteLinks} from "./links";
import type {SharedImage} from "./metadata";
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

/** 項目に添える画像を、共有したときの画像にする。 */
export function sharedImage({repository, assets}: Context, {src, alt}: ItemImage): SharedImage {
	return {url: assets.addImage(repository.pathOf(src)).url, alt};
}

/** 出力する場所（`cp-toolkit/index.html` など）と、その中身。 */
export type OutputPage = readonly [path: string, content: string];
