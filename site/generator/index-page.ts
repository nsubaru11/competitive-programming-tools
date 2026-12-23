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

/** 索引で、1つの見出しの下に並べる項目。見出しは、説明ページのまとまりの名前にする。 */
type EntryGroup = {readonly item: Item; readonly entries: readonly Entry[]};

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

/**
 * 索引の項目を、説明ページのまとまりごとに集め、名前の順に並べる。
 * 同じソースが複数の表にあれば、説明ページのあるもの、まとまりの先頭のページにあるものの順に選ぶ。
 */
function groupEntries(index: Index, docs: readonly ItemDocs[]): readonly EntryGroup[] {
	const found = docs.flatMap(({item, documents}) => documents
		.filter(({source}) => source.startsWith(`${index.folder}/`))
		.flatMap((document, i) => entriesOf(document, index).map(entry => ({...entry, item, priority: (entry.guide ? 2 : 0) + (i === 0 ? 1 : 0)}))));
	const chosen = [...Map.groupBy(found, ({source}) => source.text).values()].map(same => same.toSorted((a, b) => b.priority - a.priority)[0]!);
	return docs
		.map(({item}) => ({item, entries: chosen.filter(entry => entry.item === item).toSorted((a, b) => a.name.localeCompare(b.name, "en"))}))
		.filter(({entries}) => entries.length > 0);
}

/** 説明ページの表から作った索引のページ。 */
export function indexPage({base, frame}: Context, {id, name, summary}: Item, index: Index, docs: readonly ItemDocs[]): OutputPage {
	const messages = messagesOf(DEFAULT_LANGUAGE);
	const groups = groupEntries(index, docs);
	if (groups.length === 0) throw new Error(`index of ${id} has no entry`);
	const toc = tocSidebar(groups.map(({item, entries}) => ({level: 2, id: item.id, text: html`${item.name} <small>${entries.length}</small>`})), messages);
	return [`${id}/index.html`, renderPage(frame, {
		language: DEFAULT_LANGUAGE,
		trail: [{title: html`${name}`, url: `${base}${id}/`}],
		description: summary,
		program: null,
		main: documentLayout(null, toc, html`<h1>${name}</h1>
<p>${summary}</p>
${groups.map(({item, entries}) => html`<h2 id="${item.id}">${item.name}</h2>
<ul class="entries">
${entries.map(entry => html`<li><a class="name" href="${entry.guide ?? entry.table}"><code>${entry.name}</code>${entry.note}</a><span>${entry.summary}</span><a class="source" href="${entry.source}">${messages.source}</a></li>
`)}</ul>
`)}`),
	})];
}
