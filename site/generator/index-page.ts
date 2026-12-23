import type {Index, Item} from "./config";
import type {Context, OutputPage} from "./context";
import type {ItemDocs, PageDocument} from "./docs-page";
import {documentLayout, tocSidebar} from "./document-layout";
import {html, Html} from "./html";
import {renderPage} from "./layout";
import {DEFAULT_LANGUAGE, messagesOf} from "./messages";
import {plainText, readTables} from "./tables";

/** 索引の1項目。 */
type Entry = {
	readonly name: string;
	/** 表で名前の後ろに書いた注記（「（未実装）」など）。 */
	readonly note: string;
	readonly summary: Html;
	readonly source: Html;
	/** 説明ページ。無ければ null。 */
	readonly guide: Html | null;
	/** この項目を書いた表の場所。 */
	readonly table: string;
};

function linksIn({text}: Html): readonly Html[] {
	return [...text.matchAll(/<a href="([^"]*)"/g)].map(([, href = ""]) => new Html(href));
}

/** 文書の表の行を、ソースごとの項目にする。ソースの列が無い表からは、何も作らない。 */
function entriesOf({url, document}: PageDocument, index: Index): readonly Entry[] {
	return readTables(document.body).flatMap(({headingId, columns, rows}) => rows.flatMap(row => {
		const cell = (names: readonly string[]): Html => row[columns.findIndex(column => names.includes(column))] ?? new Html("");
		return linksIn(cell(index.source)).map(source => ({
			name: decodeURI(source.text).replace(/^.*\//, "").replace(/\.[^.]+$/, ""),
			note: /（[^）]*）/.exec(plainText(row[0]!))?.[0] ?? "",
			summary: cell(index.summary),
			source,
			guide: linksIn(cell(index.guide))[0] ?? null,
			// 題のすぐ下の表なら、ページの先頭を開く
			table: headingId === null || headingId === document.headings[0]?.id ? url : `${url}#${headingId}`,
		}));
	}));
}

/** 説明ページの表から作った索引のページ。項目ごとの見出しで分け、名前の順に並べる。 */
export function indexPage({base, frame}: Context, {id, name, summary}: Item, index: Index, docs: readonly ItemDocs[]): OutputPage {
	const messages = messagesOf(DEFAULT_LANGUAGE);
	const found = docs.flatMap(({item, documents}) => documents
		.filter(({source}) => source.startsWith(`${index.folder}/`))
		.flatMap((document, i) => entriesOf(document, index).map(entry => ({...entry, item, priority: (entry.guide ? 2 : 0) + (i === 0 ? 1 : 0)}))));
	// 同じソースが複数の表にあれば、説明ページのあるもの、項目の先頭のページにあるものの順に選ぶ
	const entries = [...Map.groupBy(found, ({source}) => source.text).values()].map(same => same.toSorted((a, b) => b.priority - a.priority)[0]!);
	if (entries.length === 0) throw new Error(`index of ${id} has no entry`);
	const groups = docs
		.map(({item}) => ({item, listed: entries.filter(entry => entry.item === item).toSorted((a, b) => a.name.localeCompare(b.name, "en"))}))
		.filter(({listed}) => listed.length > 0);
	const toc = tocSidebar(groups.map(({item, listed}) => ({level: 2, id: item.id, text: html`${item.name} <small>${listed.length}</small>`})), messages);
	return [`${id}/index.html`, renderPage(frame, {
		language: DEFAULT_LANGUAGE,
		trail: [{title: html`${name}`, url: `${base}${id}/`}],
		description: summary,
		program: null,
		main: documentLayout(null, toc, html`<h1>${name}</h1>
<p>${summary}</p>
${groups.map(({item, listed}) => html`<h2 id="${item.id}">${item.name}</h2>
<ul class="entries">
${listed.map(entry => html`<li><a class="name" href="${entry.guide ?? entry.table}"><code>${entry.name}</code>${entry.note}</a><span>${entry.summary}</span><a class="source" href="${entry.source}">${messages.source}</a></li>
`)}</ul>
`)}`),
	})];
}
