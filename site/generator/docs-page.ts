import type {Item} from "./config";
import type {Context, OutputPage} from "./context";
import {html, type Html} from "./html";
import {renderPage} from "./layout";
import type {MarkdownDocument} from "./markdown";
import {messagesOf, type Language, type Messages} from "./messages";
import {navigationOf, trailTo, type NavigationGroup, type NavigationItem} from "./navigation";
import type {Page} from "./pages";

/** 説明ページ1つ分の、変換した文書。 */
export type PageDocument = Page & {readonly url: string; readonly document: MarkdownDocument};

/** 項目1つ分の説明ページ。先頭が項目の説明。 */
export type ItemDocs = {readonly item: Item; readonly lang: Language; readonly documents: readonly PageDocument[]};

/** 目次を付ける見出しの数の下限。短いページには付けない。 */
const MIN_HEADINGS = 3;

/** 狭い画面では畳んでおき、広い画面では横に開いたままにする一覧。開いたままにするのは CSS なので、スクリプトは使わない。 */
function sidebar(name: string, title: string, content: Html): Html {
	return html`<details class="side ${name}">
<summary>${title}</summary>
<nav aria-label="${title}">
${content}</nav>
</details>
`;
}

/** trail は、一覧の項目から今のページまでの道のり。下の階層は、その途中にある項目だけを開く。 */
function pagesSidebar(name: string, navigation: readonly NavigationGroup[], trail: readonly NavigationItem[], messages: Messages): Html | null {
	// ページが1つだけなら、一覧は要らない
	if (navigation.flatMap(group => group.items).length < 2) return null;
	const current = trail.at(-1);
	const list = (items: readonly NavigationItem[]): Html => html`<ul>
${items.map(item => html`<li><a href="${item.url}"${item === current ? html` aria-current="page"` : null}>${item.title}</a>${item.below.length > 0 && trail.includes(item) ? html`
${list(item.below)}` : null}</li>
`)}</ul>
`;
	return sidebar("pages", messages.pagesOf(name), html`${navigation.map(({title, items}) => html`${title && html`<p>${title}</p>
`}${list(items)}`)}`);
}

function tocSidebar({headings}: MarkdownDocument, messages: Messages): Html | null {
	const listed = headings.filter(({level}) => level === 2 || level === 3);
	if (listed.length < MIN_HEADINGS) return null;
	return sidebar("toc", messages.toc, html`<ul>
${listed.map(({level, id, text}) => html`<li class="level-${level}"><a href="#${id}">${text}</a></li>
`)}</ul>
`);
}

/** 項目1つ分の説明ページを作る。 */
export function docsPages({frame}: Context, {item: {name, summary}, lang, documents}: ItemDocs): readonly OutputPage[] {
	const messages = messagesOf(lang);
	const first = documents[0]!;
	const navigation = navigationOf(documents, messages.otherPages);
	return documents.map(({path, url, document}) => {
		const trail = trailTo(url, navigation.flatMap(group => group.items));
		const pagesList = pagesSidebar(name, navigation, trail, messages);
		const toc = tocSidebar(document, messages);
		return [`${path}index.html`, renderPage(frame, {
			language: lang,
			trail: [{title: html`${name}`, url: first.url}, ...trail.filter(item => item.url !== first.url)],
			description: url === first.url ? summary : null,
			program: null,
			main: html`<div class="docs${pagesList && " with-pages"}${toc && " with-toc"}">
${pagesList}${toc}<main id="main" class="document">
${document.body}</main>
</div>`,
		})];
	});
}
