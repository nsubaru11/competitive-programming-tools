import type {Content} from "./assets";

type Reference = {readonly url: string; readonly isResource: boolean};
type PageLinks = {readonly ids: ReadonlySet<string>; readonly references: readonly Reference[]; readonly duplicated: readonly string[]};

function readPage(page: string): PageLinks {
	const ids = new Set<string>();
	const duplicated: string[] = [];
	const references: Reference[] = [];
	new HTMLRewriter()
		.on("[id]", {
			element(element) {
				const id = element.getAttribute("id")!;
				if (ids.has(id)) duplicated.push(id);
				ids.add(id);
			},
		})
		.on("a[href]", {
			element(element) {
				references.push({url: element.getAttribute("href")!, isResource: false});
			},
		})
		.on("link[href]", {
			element(element) {
				references.push({url: element.getAttribute("href")!, isResource: true});
			},
		})
		.on("[src]", {
			element(element) {
				references.push({url: element.getAttribute("src")!, isResource: true});
			},
		})
		.transform(page);
	return {ids, references, duplicated};
}

/**
 * 出来上がったサイトを読み、開けないリンクと、外から読み込むファイルを探す。
 * base は、サイトの URL の先頭のパス。ほかのサイトへのリンクは、つながるかどうかまでは確かめない。
 */
export function findBrokenLinks(files: ReadonlyMap<string, Content>, base: string): readonly string[] {
	const pages = new Map([...files].flatMap(([path, content]) => path.endsWith(".html") && typeof content === "string" ? [[path, readPage(content)] as const] : []));
	return [...pages].flatMap(([path, {ids, references, duplicated}]) => {
		const problemOf = ({url, isResource}: Reference): string | null => {
			const [target = "", fragment] = url.split("#", 2);
			if (target !== "" && !target.startsWith(base)) {
				if (isResource) return `loads a file from another site: ${url}`;
				return /^(https:|mailto:)/.test(target) ? null : `link is not resolved: ${url}`;
			}
			const inside = target.slice(base.length);
			const file = target === "" ? path : inside === "" || inside.endsWith("/") ? `${inside}index.html` : inside;
			if (!files.has(file)) return `page does not exist: ${url}`;
			const known = target === "" ? ids : pages.get(file)?.ids;
			return fragment === undefined || known?.has(decodeURIComponent(fragment)) ? null : `heading does not exist: ${url}`;
		};
		return [
			...duplicated.map(id => `${path}: id is duplicated: ${id}`),
			...references.flatMap(reference => problemOf(reference) ?? []).map(problem => `${path}: ${problem}`),
		];
	});
}
