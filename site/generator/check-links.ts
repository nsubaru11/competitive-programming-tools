import {splitUrl} from "@cp-tools/shared";
import type {Content} from "./assets";
import {outputPath} from "./output-path";

type Reference = {readonly url: string; readonly isResource: boolean};
type PageLinks = {readonly ids: ReadonlySet<string>; readonly references: readonly Reference[]; readonly problems: readonly string[]};

function readPage(page: string): PageLinks {
	const ids = new Set<string>();
	const names = new Set<string>();
	const references: Reference[] = [];
	const problems: string[] = [];
	const hidden: string[] = [];
	let text = "";
	const refer = (attribute: string, isResource: boolean): HTMLRewriterTypes.HTMLRewriterElementContentHandlers => ({
		element(element) {
			references.push({url: element.getAttribute(attribute)!, isResource});
		},
	});
	const reject = (attribute: string): HTMLRewriterTypes.HTMLRewriterElementContentHandlers => ({
		element(element) {
			problems.push(`${attribute} is not supported: ${element.getAttribute(attribute)}`);
		},
	});
	new HTMLRewriter()
		.on("[id]", {
			element(element) {
				const id = element.getAttribute("id")!;
				if (ids.has(id)) problems.push(`id is duplicated: ${id}`);
				ids.add(id);
			},
		})
		.on("a[name]", {
			element(element) {
				names.add(element.getAttribute("name")!);
			},
		})
		.on("a[href], area[href]", refer("href", false))
		.on("link[href]", refer("href", true))
		.on("[src]", refer("src", true))
		.on("[poster]", refer("poster", true))
		.on("object[data]", refer("data", true))
		// 複数の URL を並べる書き方は、読み取って確かめる代わりに使えないようにする
		.on("[srcset]", reject("srcset"))
		.on("[imagesrcset]", reject("imagesrcset"))
		// <noscript> の中は、タグではなく1つの文字列として渡される
		.on("noscript", {
			text(chunk) {
				text += chunk.text;
				if (!chunk.lastInTextNode) return;
				hidden.push(text);
				text = "";
			},
		})
		.transform(page);
	const inside = hidden.map(readPage);
	return {
		ids: new Set([...ids, ...names]),
		references: [...references, ...inside.flatMap(links => links.references)],
		problems: [...problems, ...inside.flatMap(links => links.problems)],
	};
}

function decodeFragment(fragment: string): string | null {
	try {
		return decodeURIComponent(fragment.slice(1));
	} catch {
		return null;
	}
}

/**
 * 出来上がったサイトを読み、開けないリンクと、外から読み込むファイルを探す。
 * site は、サイトの URL。ほかのサイトへのリンクは、つながるかどうかまでは確かめない。
 */
export function findBrokenLinks(files: ReadonlyMap<string, Content>, site: string): readonly string[] {
	const {origin, pathname: base} = new URL(site);
	const pages = new Map([...files].flatMap(([path, content]) => path.endsWith(".html") && typeof content === "string" ? [[path, readPage(content)] as const] : []));
	return [...pages].flatMap(([path, {ids, references, problems}]) => {
		const problemOf = ({url, isResource}: Reference): string | null => {
			const {path: target, query, fragment} = splitUrl(url.startsWith(site) ? url.slice(origin.length) : url);
			const isSamePage = target === "" && query === "";
			if (!isSamePage && !target.startsWith(base)) {
				if (isResource) return `loads a file from another site: ${url}`;
				return /^(https:|mailto:)/.test(target) ? null : `link is not resolved: ${url}`;
			}
			const file = isSamePage ? path : outputPath(target, base);
			const heading = decodeFragment(fragment);
			if (file === null || heading === null) return `URL cannot be decoded: ${url}`;
			if (!files.has(file)) return `page does not exist: ${url}`;
			const known = isSamePage ? ids : pages.get(file)?.ids;
			return fragment === "" || known?.has(heading) ? null : `heading does not exist: ${url}`;
		};
		return [...problems, ...references.flatMap(reference => problemOf(reference) ?? [])].map(problem => `${path}: ${problem}`);
	});
}
