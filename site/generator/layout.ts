import type {Link, SiteInfo} from "./config";
import {html, type Html} from "./html";
import {descriptionTag, metadataTags, type SharedImage} from "./metadata";
import {messagesOf, type Language} from "./messages";

/** どのページにも共通の部分。 */
export type Frame = {
	readonly info: SiteInfo;
	/** トップページ、CSS、アイコンの URL。 */
	readonly home: string;
	readonly style: string;
	readonly icon: string;
	/** コードのフォントのライセンスの原文の URL。 */
	readonly fontLicense: string;
	/** サイトでの URL に直したリンク。 */
	readonly footer: readonly Link[];
};

/** ブラウザで動くページで読み込むものと、通信を許す相手。 */
export type Program = {
	readonly script: string;
	readonly style: string;
	/** スクリプトが読む JSON のファイル。URL は、script 要素の data-json 属性で渡す。大きくてもすぐ使えるように、スクリプトを待たずに読み始める。 */
	readonly data: string | null;
	readonly connect: readonly string[];
};

export type PageContent = {
	readonly language: Language;
	/** トップページからの道のり。最後が今のページで、トップページでは空にする。 */
	readonly trail: readonly {readonly title: Html; readonly url: string}[];
	/** このページの URL のパス。どの URL でも開く 404 のページでは null にし、検索と共有のための情報を付けない。 */
	readonly url: string | null;
	readonly description: Html | string | null;
	/** リンクを共有したときに表示する画像。 */
	readonly image: SharedImage | null;
	readonly program: Program | null;
	readonly main: Html;
};

/** 読み込むものと通信先を、このサイトと、許した相手だけにする。応答ヘッダーを変えられないので、HTML の中に書く。 */
function contentSecurityPolicy(program: Program | null): string {
	const connect = program ? [...program.data === null ? [] : ["'self'"], ...program.connect] : [];
	return [
		"default-src 'none'",
		"style-src 'self'",
		"font-src 'self'",
		"img-src 'self'",
		...(program ? ["script-src 'self'"] : []),
		...(connect.length > 0 ? [`connect-src ${connect.join(" ")}`] : []),
		"base-uri 'none'",
		"form-action 'none'",
	].join("; ");
}

/** ほかのサイトへのリンクを、新しいタブで開くようにする。site は、このサイトの URL。 */
function openOtherSitesInNewTab(page: string, site: string): string {
	return new HTMLRewriter().on("a[href]", {
		element(element) {
			const url = element.getAttribute("href")!;
			if (!/^https?:/.test(url) || url.startsWith(site)) return;
			element.setAttribute("target", "_blank");
			element.setAttribute("rel", "noopener");
		},
	}).transform(page);
}

/** 共通の枠に、ページの中身を入れる。 */
export function renderPage({info, home, style, icon, fontLicense, footer}: Frame, {language, trail, url, description, image, program, main}: PageContent): string {
	const messages = messagesOf(language);
	// トップページでは、サイトの名前だけだと用途が分からないので、見出しを使う
	const titles = trail.length === 0 ? [html`${info.heading}`] : trail.map(({title}) => title).toReversed();
	const page = html`<!DOCTYPE html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy(program)}">
<title>${titles.map(title => html`${title} - `)}${info.name}</title>
${descriptionTag(description)}${url && metadataTags(info, {title: titles[0]!, url, description, image})}<link rel="icon" href="${icon}">
<link rel="stylesheet" href="${style}">
${program && html`<link rel="stylesheet" href="${program.style}">
${program.data && html`<link rel="preload" href="${program.data}" as="fetch" crossorigin>\n`}<script type="module" src="${program.script}"${program.data && html` data-json="${program.data}"`}></script>
`}</head>
<body>
<a class="skip" href="#main">${messages.skip}</a>
<header class="site-header">
<a class="site-name" href="${home}">${info.name}</a>
${trail.length > 0 ? html`<nav class="trail" aria-label="${messages.trail}"><ol>
${trail.map(({title, url}, i) => html`<li>${i === trail.length - 1 ? html`<span aria-current="page">${title}</span>` : html`<a href="${url}">${title}</a>`}</li>\n`)}</ol></nav>
` : null}<a class="repository" href="${info.repository}">GitHub</a>
</header>
${main}
<footer class="site-footer">
${footer.map(({label, href}) => html`<a href="${href}">${label}</a>\n`)}<a href="${fontLicense}">${messages.fontLicense}</a>
</footer>
</body>
</html>
`;
	return openOtherSitesInNewTab(page.text, info.url);
}
