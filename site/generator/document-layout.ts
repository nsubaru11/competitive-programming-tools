import {html, type Html} from "./html";
import type {Heading} from "./markdown";
import type {Messages} from "./messages";
import type {NavigationGroup, NavigationItem} from "./navigation";

/** 目次を付ける見出しの数の下限。短いページには付けない。 */
const MIN_HEADINGS = 3;

/**
 * 狭い画面では畳んでおき、広い画面では横に開いたままにする一覧。
 * 画面の幅で開閉するにはスクリプトが要るので、畳めるものと開いたままのものを両方書き、CSS でどちらか一方だけを出す。
 */
function sidebar(name: string, title: string, content: Html): Html {
	return html`<details class="side ${name}">
<summary>${title}</summary>
<nav aria-label="${title}">
${content}</nav>
</details>
<nav class="side wide ${name}" aria-label="${title}">
<h2>${title}</h2>
${content}</nav>
`;
}

/**
 * 項目のページの一覧。ページが1つだけなら null。
 * trail は、一覧の項目から今のページまでの道のり。下の階層は、その途中にある項目だけを開く。
 */
export function pagesSidebar(name: string, navigation: readonly NavigationGroup[], trail: readonly NavigationItem[], messages: Messages): Html | null {
	if (navigation.flatMap(group => group.items).length < 2) return null;
	const current = trail.at(-1);
	const link = (item: NavigationItem): Html => html`<a href="${item.url}"${item === current ? html` aria-current="page"` : null}>${item.title}</a>`;
	const list = (items: readonly NavigationItem[]): Html => html`<ul>
${items.map(item => html`<li>${link(item)}${item.below.length > 0 && trail.includes(item) ? html`\n${list(item.below)}` : null}</li>\n`)}</ul>
`;
	return sidebar("pages", messages.pagesOf(name), html`${navigation.map(({title, items}) => html`${title && html`<p>${title}</p>\n`}${list(items)}`)}`);
}

/** ページの中の見出しの一覧。短いページなら null。 */
export function tocSidebar(headings: readonly Heading[], messages: Messages): Html | null {
	const listed = headings.filter(({level}) => level === 2 || level === 3);
	if (listed.length < MIN_HEADINGS) return null;
	return sidebar("toc", messages.toc, html`<ul>
${listed.map(({level, id, text}) => html`<li class="level-${level}"><a href="#${id}">${text}</a></li>
`)}</ul>
`);
}

/** 文書のページの本文と、横に置く一覧を並べる。 */
export function documentLayout(pages: Html | null, toc: Html | null, body: Html): Html {
	return html`<div class="docs${pages && " with-pages"}${toc && " with-toc"}">
${pages}${toc}<main id="main" class="document">
${body}</main>
</div>`;
}
