import type {Item, Section, SiteInfo} from "./config";
import type {Context, OutputPage} from "./context";
import {html, type Html} from "./html";
import {renderPage} from "./layout";
import {renderDocument} from "./markdown";
import {DEFAULT_LANGUAGE, messagesOf} from "./messages";

function card({repository, assets, links}: Context, {name, kind, summary, image, links: actions}: Item): Html {
	const added = image && assets.addImage(repository.pathOf(image.src));
	const buttons = actions.map(({label, href}, i) => html`<a class="button${i === 0 ? " primary" : null}" href="${links.from("").link(href)}">${label}</a>`);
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

/** 項目の一覧と、その下の文章（notes の Markdown）を並べたトップページ。 */
export function topPage(context: Context, {heading, description}: SiteInfo, sections: readonly Section[], notes: string): OutputPage {
	const {frame, repository, links} = context;
	return ["index.html", renderPage(frame, {
		language: DEFAULT_LANGUAGE,
		trail: [],
		description,
		program: null,
		main: html`<main id="main" class="page top">
<h1>${heading}</h1>
<p class="lead">${description}</p>
${sections.map(({title, items}) => html`<section>
<h2>${title}</h2>
<div class="cards">
${items.map(item => card(context, item))}</div>
</section>
`)}<div class="document">
${renderDocument(repository.read(notes), links.from(notes)).body}</div>
</main>`,
	})];
}

/** 無い URL を開いたときに、GitHub Pages が返すページ。 */
export function notFoundPage({base, frame}: Context): OutputPage {
	const {notFound, notFoundDetail, backToTop} = messagesOf(DEFAULT_LANGUAGE);
	return ["404.html", renderPage(frame, {
		language: DEFAULT_LANGUAGE,
		trail: [{title: html`${notFound}`, url: base}],
		description: null,
		program: null,
		main: html`<main id="main" class="page">
<h1>${notFound}</h1>
<p class="lead">${notFoundDetail}</p>
<p class="actions"><a class="button primary" href="${base}">${backToTop}</a></p>
</main>`,
	})];
}
