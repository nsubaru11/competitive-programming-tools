import {loadApp} from "./app";
import type {Item, Section, SiteInfo} from "./config";
import type {Context, OutputPage} from "./context";
import {forReader, html, type Html} from "./html";
import {renderPage} from "./layout";
import type {MarkdownDocument} from "./markdown";
import {DEFAULT_LANGUAGE, messagesOf} from "./messages";

function card({repository, assets, links}: Context, {name, kind, summary, image, links: actions}: Item): Html {
	const added = image && assets.addImage(repository.pathOf(image.src));
	const buttons = actions.map(({label, href}, i) => html`<a class="button${i === 0 ? " primary" : null}" href="${links.from("").link(href)}">${label}${forReader(name)}</a>`);
	return html`<article class="card">
${added && html`<img src="${added.url}" alt="${image.alt}"${added.size && html` width="${added.size.width}" height="${added.size.height}"`}>
`}<div>
<h3>${name} <small>${kind}</small></h3>
<p>${summary}</p>
<p class="actions">${buttons}</p>
</div>
</article>
`;
}

/** 説明、ツール（app）、項目の一覧、文章（notes）を順に並べたトップページ。 */
export async function topPage(context: Context, {heading, description, app}: SiteInfo, sections: readonly Section[], notes: MarkdownDocument): Promise<OutputPage> {
	const loaded = app && await loadApp(context, app);
	return ["index.html", renderPage(context.frame, {
		language: DEFAULT_LANGUAGE,
		trail: [],
		url: context.base,
		description,
		image: null,
		program: loaded?.program ?? null,
		main: html`<main id="main" class="page top">
<h1>${heading}</h1>
<p class="lead">${description}</p>
${loaded?.body ?? null}${sections.map(({title, items}) => html`<section>
<h2>${title}</h2>
<div class="cards">
${items.map(item => card(context, item))}</div>
</section>
`)}<div class="document">
${notes.body}</div>
</main>`,
	})];
}

/** 無い URL を開いたときに GitHub Pages が返すページの、出力する場所。 */
export const NOT_FOUND = "404.html";

/** 無い URL を開いたときに、GitHub Pages が返すページ。 */
export function notFoundPage({base, frame}: Context): OutputPage {
	const {notFound, notFoundDetail, backToTop} = messagesOf(DEFAULT_LANGUAGE);
	return [NOT_FOUND, renderPage(frame, {
		language: DEFAULT_LANGUAGE,
		trail: [{title: html`${notFound}`, url: base}],
		url: null,
		description: null,
		image: null,
		program: null,
		main: html`<main id="main" class="page">
<h1>${notFound}</h1>
<p class="lead">${notFoundDetail}</p>
<p class="actions"><a class="button primary" href="${base}">${backToTop}</a></p>
</main>`,
	})];
}
