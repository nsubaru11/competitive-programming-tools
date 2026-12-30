import type {Image} from "./assets";
import type {SiteInfo} from "./config";
import {Html, html} from "./html";

/** 共有したときに表示する画像。 */
export type SharedImage = Pick<Image, "url"> & {readonly alt: string};

export type PageMetadata = {
	/** サイトの名前を付けない、ページの題。 */
	readonly title: Html;
	/** このページの URL のパス。 */
	readonly url: string;
	readonly description: Html | string | null;
	readonly image: SharedImage | null;
};

/** 属性の値にする。本文から取り出した文字には、引用符がそのまま残っていることがある。 */
function attribute(value: Html | string): Html | string {
	return value instanceof Html ? new Html(value.text.replaceAll('"', "&quot;")) : value;
}

/** ページの概要。検索の結果などに使われる。 */
export function descriptionTag(description: Html | string | null): Html | null {
	return description === null ? null : html`<meta name="description" content="${attribute(description)}">\n`;
}

/** 検索サービスに伝える正規の URL と、リンクを共有したときに表示する情報（Open Graph）。URL は、サイトの外から読めるように https:// から書く。 */
export function metadataTags(info: SiteInfo, {title, url, description, image}: PageMetadata): Html {
	const address = new URL(url, info.url).href;
	return html`<link rel="canonical" href="${address}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${info.name}">
<meta property="og:title" content="${attribute(title)}">
<meta property="og:url" content="${address}">
${description && html`<meta property="og:description" content="${attribute(description)}">\n`}${image && html`<meta property="og:image" content="${new URL(image.url, info.url).href}">
<meta property="og:image:alt" content="${image.alt}">
`}`;
}
