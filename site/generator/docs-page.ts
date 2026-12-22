import type {PageGroup, Tool} from "./config";
import type {Context, OutputPage} from "./context";
import {html, type Html} from "./html";
import {renderPage} from "./layout";
import {renderDocument, type MarkdownDocument} from "./markdown";
import {messagesOf, type Messages} from "./messages";
import {navigationOf, type NavigationGroup, type Page} from "./pages";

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

function pagesSidebar(tool: string, navigation: readonly NavigationGroup[], current: string, messages: Messages): Html | null {
	// ページが1つだけなら、一覧は要らない
	if (navigation.flatMap(group => group.items).length < 2) return null;
	return sidebar("pages", messages.pagesOf(tool), html`${navigation.map(({title, items}) => html`${title && html`<p>${title}</p>
`}<ul>
${items.map(({title, url}) => html`<li><a href="${url}"${url === current ? html` aria-current="page"` : null}>${title}</a></li>
`)}</ul>
`)}`);
}

function tocSidebar({headings}: MarkdownDocument, messages: Messages): Html | null {
	const listed = headings.filter(({level}) => level === 2 || level === 3);
	if (listed.length < MIN_HEADINGS) return null;
	return sidebar("toc", messages.toc, html`<ul>
${listed.map(({level, id, text}) => html`<li class="level-${level}"><a href="#${id}">${text}</a></li>
`)}</ul>
`);
}

/** ツール1つ分の説明ページを作る。 */
export function docsPages({base, frame, repository, links}: Context, {name, summary}: Tool, {lang}: PageGroup, pages: readonly Page[]): readonly OutputPage[] {
	const messages = messagesOf(lang);
	const rendered = pages.map(page => {
		const document = renderDocument(repository.read(page.source), links.from(page.source));
		return {...page, document, title: document.title, url: base + page.path};
	});
	const first = rendered[0]!;
	const navigation = navigationOf(rendered, first.document.links, messages.otherPages);
	return rendered.map(({path, url, title, document}) => {
		const pagesList = pagesSidebar(name, navigation, url, messages);
		const toc = tocSidebar(document, messages);
		return [`${path}index.html`, renderPage(frame, {
			language: lang,
			trail: [{title: html`${name}`, url: first.url}, ...(url === first.url ? [] : [{title, url}])],
			description: url === first.url ? summary : null,
			program: null,
			main: html`<div class="docs${pagesList && " with-pages"}${toc && " with-toc"}">
${pagesList}${toc}<main id="main" class="document">
${document.body}</main>
</div>`,
		})];
	});
}
