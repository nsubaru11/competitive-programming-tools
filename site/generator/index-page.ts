import {splitUrl} from "@cp-tools/shared";
import type {Index, Item} from "./config";
import type {Context, OutputPage} from "./context";
import type {ItemDocs, PageDocument} from "./docs-page";
import {documentLayout, tocSidebar} from "./document-layout";
import {forReader, html, Html} from "./html";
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
	return [...text.matchAll(/<a\b[^>]*?\shref="([^"]*)"/g)].map(([, href = ""]) => new Html(href));
}

/** 表で名前の後ろに書いた注記。ソースが複数ある行では、/ で区切った名前ごとに読む。 */
function notesIn(names: string, count: number): readonly string[] {
	const parts = count === 1 ? [names] : names.split("/");
	const notes = parts.map(part => /（[^）]*）/.exec(part)?.[0] ?? "");
	if (parts.length === count) return notes;
	if (notes.every(note => note === "")) return Array<string>(count).fill("");
	throw new Error(`index cannot tell which source has the note; write a row for each source: ${names}`);
}

/** ソースごとの説明ページ。1つだけなら、どのソースにも同じページを使う。 */
function guidesFor(guides: readonly Html[], count: number, names: string): readonly (Html | null)[] {
	if (guides.length <= 1 || count === 1) return Array<Html | null>(count).fill(guides[0] ?? null);
	if (guides.length === count) return guides;
	throw new Error(`index cannot tell which source has the guide; write a row for each source: ${names}`);
}

/** 文書の表の行を、ソースごとの項目にする。ソースの列が無い表からは、何も作らない。 */
function entriesOf({url, document}: PageDocument, index: Index): readonly Entry[] {
	return readTables(document.body).flatMap(({headingId, columns, rows}) => rows.flatMap(row => {
		const cell = (names: readonly string[]): Html => {
			const content = row[columns.findIndex(column => names.includes(column))]?.text ?? "";
			// 索引のページに移しても、元のページの見出しにつながるようにする
			return new Html(content.replace(/(<a\b[^>]*?\shref=")#/g, `$1${url}#`));
		};
		const sources = linksIn(cell(index.source));
		if (sources.length === 0) return [];
		const names = plainText(row[0]!);
		const notes = notesIn(names, sources.length);
		const guides = guidesFor(linksIn(cell(index.guide)), sources.length, names);
		return sources.map((source, i) => ({
			name: decodeURI(splitUrl(source.text).path).replace(/^.*\//, "").replace(/\.[^.]+$/, ""),
			note: notes[i]!,
			summary: cell(index.summary),
			source,
			guide: guides[i]!,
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
		url: `${base}${id}/`,
		description: summary,
		image: null,
		program: null,
		main: documentLayout(null, toc, html`<h1>${name}</h1>
<p>${summary}</p>
${groups.map(({item, entries}) => html`<h2 id="${item.id}">${item.name}</h2>
<ul class="entries">
${entries.map(entry => html`<li><a class="name" href="${entry.guide ?? entry.table}"><code>${entry.name}</code>${entry.note}</a><span>${entry.summary}</span><a class="source" href="${entry.source}">${messages.source}${forReader(entry.name)}</a></li>
`)}</ul>
`)}`),
	})];
}
