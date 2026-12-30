import type {Item} from "./config";
import {sharedImage, type Context, type OutputPage} from "./context";
import {documentLayout, pagesSidebar, tocSidebar} from "./document-layout";
import {html} from "./html";
import {renderPage} from "./layout";
import type {MarkdownDocument} from "./markdown";
import {messagesOf, type Language} from "./messages";
import {navigationOf, trailTo} from "./navigation";
import type {Page} from "./pages";
import {readSummary} from "./summary";

/** 説明ページ1つ分の、変換した文書。 */
export type PageDocument = Page & {readonly url: string; readonly document: MarkdownDocument};

/** 項目1つ分の説明ページ。先頭が項目の説明。 */
export type ItemDocs = {readonly item: Item; readonly lang: Language; readonly documents: readonly PageDocument[]};

/** 項目1つ分の説明ページを作る。項目の説明と画像は、先頭のページにだけ使う。 */
export function docsPages(context: Context, {item: {name, summary, image}, lang, documents}: ItemDocs): readonly OutputPage[] {
	const messages = messagesOf(lang);
	const first = documents[0]!;
	const navigation = navigationOf(documents, messages.otherPages);
	return documents.map(({path, url, document}) => {
		const trail = trailTo(url, navigation.flatMap(group => group.items));
		return [`${path}index.html`, renderPage(context.frame, {
			language: lang,
			trail: [{title: html`${name}`, url: first.url}, ...trail.filter(item => item.url !== first.url)],
			url,
			description: url === first.url ? summary : readSummary(document.body),
			image: url === first.url && image ? sharedImage(context, image) : null,
			program: null,
			main: documentLayout(pagesSidebar(name, navigation, trail, messages), tocSidebar(document.headings, messages), document.body),
		})];
	});
}
