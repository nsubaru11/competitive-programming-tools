import type {Item} from "./config";
import type {Context, OutputPage} from "./context";
import {documentLayout, pagesSidebar, tocSidebar} from "./document-layout";
import {html} from "./html";
import {renderPage} from "./layout";
import type {MarkdownDocument} from "./markdown";
import {messagesOf, type Language} from "./messages";
import {navigationOf, trailTo} from "./navigation";
import type {Page} from "./pages";

/** 説明ページ1つ分の、変換した文書。 */
export type PageDocument = Page & {readonly url: string; readonly document: MarkdownDocument};

/** 項目1つ分の説明ページ。先頭が項目の説明。 */
export type ItemDocs = {readonly item: Item; readonly lang: Language; readonly documents: readonly PageDocument[]};

/** 項目1つ分の説明ページを作る。 */
export function docsPages({frame}: Context, {item: {name, summary}, lang, documents}: ItemDocs): readonly OutputPage[] {
	const messages = messagesOf(lang);
	const first = documents[0]!;
	const navigation = navigationOf(documents, messages.otherPages);
	return documents.map(({path, url, document}) => {
		const trail = trailTo(url, navigation.flatMap(group => group.items));
		return [`${path}index.html`, renderPage(frame, {
			language: lang,
			trail: [{title: html`${name}`, url: first.url}, ...trail.filter(item => item.url !== first.url)],
			description: url === first.url ? summary : null,
			program: null,
			main: documentLayout(pagesSidebar(name, navigation, trail, messages), tocSidebar(document.headings, messages), document.body),
		})];
	});
}
