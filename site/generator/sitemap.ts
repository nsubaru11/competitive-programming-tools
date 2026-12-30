import type {SiteInfo} from "./config";
import {html} from "./html";

/** サイトにあるページの一覧のファイル。検索サービスが読むほか、公開した URL が消えていないかを確かめるためにも使う。 */
export const SITEMAP = "sitemap.xml";

/** 出力した HTML のファイルを開く URL。site はサイトの URL。 */
export function pageUrl(path: string, site: string): string {
	return new URL(path.replace(/(^|\/)index\.html$/, "$1"), site).href;
}

export function createSitemap(urls: readonly string[]): string {
	return html`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => html`<url><loc>${url}</loc></url>\n`)}</urlset>
`.text;
}

/** createSitemap で作った一覧から、URL を読む。 */
export function readSitemap(xml: string): readonly string[] {
	return [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url = ""]) => url.replaceAll("&#x27;", "'").replaceAll("&amp;", "&"));
}

/** 公開中のページのうち、次のサイトに無いもの。わざと消したと設定に書いたページは除く。 */
export function lostPages(published: readonly string[], next: readonly string[], {url, removed}: Pick<SiteInfo, "url" | "removed">): readonly string[] {
	const known = new Set([...next, ...removed.map(({path}) => new URL(path, url).href)]);
	return published.filter(page => !known.has(page));
}
