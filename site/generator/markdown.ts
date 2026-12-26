import {headingAnchor} from "@cp-tools/shared";
import type {Image} from "./assets";
import {takeFormulas} from "./formulas";
import {Html} from "./html";

export type Heading = {readonly level: number; readonly id: string; readonly text: Html};

/** 本文のリンク。heading は、その前にある最後の見出し。 */
export type DocumentLink = {readonly url: string; readonly heading: Html | null};

export type MarkdownDocument = {
	/** 最初の見出し。見出しが無ければ空。 */
	readonly title: Html;
	readonly headings: readonly Heading[];
	readonly links: readonly DocumentLink[];
	readonly body: Html;
	/** 公開の前に直すこと。 */
	readonly problems: readonly string[];
};

/** 文書に書かれた場所を、サイトでの URL に直す。 */
export interface LinkResolver {
	link(href: string): string;

	/** ほかのサイトの画像なら null。 */
	image(src: string): Image | null;
}

const HEADINGS = "h1, h2, h3, h4, h5, h6";

/** 見出しの文字を読み、GitHub と同じ ID を付ける。同じ見出しの2つ目からは、番号を足す。 */
function readHeadings(source: string): readonly Heading[] {
	const headings: Heading[] = [];
	const used = new Map<string, number>();
	let text = "";
	new HTMLRewriter().on(HEADINGS, {
		element(element) {
			const level = Number(element.tagName.slice(1));
			text = "";
			element.onEndTag(() => {
				// 記号は ID に残らないので、文字参照は除くだけでよい
				const anchor = headingAnchor(text.replace(/&#?\w+;/g, "").trim());
				const count = used.get(anchor) ?? 0;
				used.set(anchor, count + 1);
				headings.push({level, id: count === 0 ? anchor : `${anchor}-${count}`, text: new Html(text.trim())});
			});
		},
		text(chunk) {
			text += chunk.text;
		},
	}).transform(source);
	return headings;
}

/** 題（#）より前にある、ほかのサイトの画像だけの段落を除く。README のバッジは、代わりの文字だけを並べても意味が伝わらないので。 */
function dropBadges(source: string): string {
	const title = source.search(/<h[1-6][ >]/);
	if (!source.startsWith("<h1", title)) return source;
	return source.slice(0, title).replace(/<p>(?:\s|<\/?a\b[^>]*>|<img src="https?:[^>]*>)+<\/p>\n?/g, "") + source.slice(title);
}

function placeImage(element: HTMLRewriterTypes.Element, {url, size}: Image): void {
	element.setAttribute("src", url);
	element.setAttribute("loading", "lazy");
	if (!size) return;
	const width = Number(element.getAttribute("width") ?? size.width);
	element.setAttribute("width", String(width));
	element.setAttribute("height", String(Math.round(width * size.height / size.width)));
}

/**
 * Markdown をページの本文にする。
 * Bun.markdown は変更の可能性がある API なので、使う場所をこの関数だけにする。
 */
export function renderDocument(markdown: string, resolver: LinkResolver): MarkdownDocument {
	const formulas = takeFormulas(markdown);
	const source = dropBadges(formulas.restore(Bun.markdown.html(formulas.markdown, {autolinks: true})));
	const headings = readHeadings(source);
	const links: DocumentLink[] = [];
	let passed = 0;
	const body = new HTMLRewriter()
		.on(HEADINGS, {
			element(element) {
				element.setAttribute("id", headings[passed++]!.id);
			},
		})
		.on("a[href]", {
			element(element) {
				const url = resolver.link(element.getAttribute("href")!);
				element.setAttribute("href", url);
				links.push({url, heading: headings[passed - 1]?.text ?? null});
			},
		})
		.on("img", {
			element(element) {
				const image = resolver.image(element.getAttribute("src") ?? "");
				// ほかのサイトの画像は読み込まず、代わりの文字を置く
				if (image) placeImage(element, image);
				else element.replace(element.getAttribute("alt") ?? "");
			},
		})
		// 表の色と余白は、GitHub と Greasy Fork のために文書に書いたもの。サイトでは CSS で決める
		.on("[style]", {
			element(element) {
				element.removeAttribute("style");
			},
		})
		.on("th, td", {
			text(chunk) {
				if (chunk.text.includes("&emsp;")) chunk.replace(chunk.text.replaceAll("&emsp;", ""), {html: true});
			},
		})
		.on("table", {
			element(element) {
				element.before(`<div class="table">`, {html: true});
				element.after("</div>", {html: true});
			},
		})
		.transform(source);
	return {title: headings[0]?.text ?? new Html(""), headings, links, body: new Html(body), problems: formulas.problems};
}
