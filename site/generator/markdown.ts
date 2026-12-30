import {createAnchorNamer} from "@cp-tools/shared";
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

/** 見出しの文字を読み、GitHub と同じ ID を付ける。文書に id を書いた見出しは、その ID のままにする。 */
function readHeadings(source: string): readonly Heading[] {
	const headings: Heading[] = [];
	const nameOf = createAnchorNamer();
	let text = "";
	new HTMLRewriter().on(HEADINGS, {
		element(element) {
			const level = Number(element.tagName.slice(1));
			const written = element.getAttribute("id");
			text = "";
			element.onEndTag(() => {
				// 記号は ID に残らないので、文字参照は除くだけでよい
				const id = written || nameOf(text.replace(/&#?\w+;/g, "").trim());
				headings.push({level, id, text: new Html(text.trim())});
			});
		},
		text(chunk) {
			text += chunk.text;
		},
	}).transform(source);
	return headings;
}

/** 題（#）より前にある、ほかのサイトの画像（isOutside が真のもの）だけの段落を除く。README のバッジは、代わりの文字だけを並べても意味が伝わらないので。 */
function dropBadges(source: string, isOutside: (src: string) => boolean): string {
	const title = source.search(/<h[1-6][ >]/);
	if (!source.startsWith("<h1", title)) return source;
	const images = /<img src="(https?:[^"]*)"[^>]*>/g;
	return source.slice(0, title).replace(/<p>(?:\s|<\/?a\b[^>]*>|<img src="https?:[^>]*>)+<\/p>\n?/g, paragraph =>
		[...paragraph.matchAll(images)].every(([, src]) => isOutside(src!)) ? "" : paragraph) + source.slice(title);
}

/** isFirst は、ページを開いてすぐ見える場所にあるか。そこにある画像は、読み込みを遅らせない。 */
function placeImage(element: HTMLRewriterTypes.Element, {url, size}: Image, isFirst: boolean): void {
	element.setAttribute("src", url);
	if (!isFirst) element.setAttribute("loading", "lazy");
	if (!size) return;
	// 50% のような幅からは高さを決められないので、画像の大きさを使う
	const written = element.getAttribute("width") ?? "";
	const width = /^[1-9]\d*$/.test(written) ? Number(written) : size.width;
	element.setAttribute("width", String(width));
	element.setAttribute("height", String(Math.round(width * size.height / size.width)));
}

/**
 * Markdown をページの本文にする。
 * Bun.markdown は変更の可能性がある API なので、使う場所をこの関数だけにする。
 */
export function renderDocument(markdown: string, resolver: LinkResolver): MarkdownDocument {
	const formulas = takeFormulas(markdown);
	const {html, problems} = formulas.restore(Bun.markdown.html(formulas.markdown, {autolinks: true}));
	const source = dropBadges(html, src => resolver.image(src) === null);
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
				if (image) placeImage(element, image, headings.slice(0, passed).every(({level}) => level === 1));
				// 属性の値は、文字参照のまま渡される
				else element.replace((element.getAttribute("alt") ?? "").replaceAll("<", "&lt;").replaceAll(">", "&gt;"), {html: true});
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
	return {
		title: headings[0]?.text ?? new Html(""), headings, links, body: new Html(body), problems: [
			...problems,
			...headings.filter(({id}) => id === "").map(({text}) => `heading needs a letter or a digit to be linked: ${text.text}`),
		]
	};
}
