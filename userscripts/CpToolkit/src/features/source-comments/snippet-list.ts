import {languageCatalog} from "@catalog/tables";
import type {Translate} from "@catalog/messages";
import {ALL_LANGUAGES, selectedSnippet, type SnippetKind, type Snippets} from "@domain/source/snippets";
import {h} from "@ui/element";

/** 一覧で選んでいるもの。draft は、まだ一覧にない入力欄。 */
export type Selection =
	| {readonly type: "item"; readonly id: string}
	| {readonly type: "override"}
	| {readonly type: "draft"};

type ListOptions = {
	readonly translate: Translate;
	readonly onSelect: (selection: Selection) => void;
};

type ListView = {
	readonly snippets: Snippets;
	readonly kind: SnippetKind;
	/** 開いているサイトのタブ。 */
	readonly site: string;
	/** この問題だけの内容を出すタブか(表示中のサイトのとき)。 */
	readonly current: boolean;
	readonly task: string;
	readonly selection: Selection;
};

export function languageName(translate: Translate, language: string): string {
	if (language === ALL_LANGUAGES) return translate("sourceComments.allLanguages");
	return languageCatalog.families.find(({id}) => id === language)?.name ?? language;
}

/** そのサイトで使える内容(専用と共通)を、言語ごとに並べる。 */
export function createSnippetList({translate, onSelect}: ListOptions) {
	const element = h("nav", {className: "snippet-list"});

	const entry = (label: string, selection: Selection, current: boolean, used: boolean, siteOnly = false): HTMLButtonElement => {
		const button = h(
			"button",
			{type: "button", className: "snippet-entry", onclick: () => onSelect(selection)},
			h("span", {className: "snippet-entry-name", textContent: label}),
			...siteOnly ? [h("span", {className: "snippet-site-only", textContent: translate("sourceComments.siteOnly")})] : [],
			...used ? [h("span", {className: "snippet-used", textContent: translate("sourceComments.used")})] : [],
		);
		button.setAttribute("aria-current", String(current));
		return button;
	};

	return {
		element,
		render({snippets, kind, site, current: onCurrentSite, task, selection}: ListView): void {
			const children: HTMLElement[] = [];
			if (kind !== "template" && onCurrentSite && snippets.overrides[kind][task]) {
				children.push(entry(translate("sourceComments.overrideEntry"), {type: "override"}, selection.type === "override", true));
			}
			const items = snippets.items.filter((item) => item.kind === kind && (!item.site || item.site === site));
			// すべての言語を先頭に、残りは言語の一覧の順に並べる
			const languages = [ALL_LANGUAGES, ...languageCatalog.families.map(({id}) => id)];
			for (const language of languages) {
				const group = items.filter((item) => item.language === language);
				if (group.length === 0) continue;
				children.push(h("h4", {textContent: languageName(translate, language)}));
				for (const item of group) {
					const current = selection.type === "item" && selection.id === item.id;
					// 印は、このサイトで実際に使う内容に付ける
					const used = selectedSnippet(snippets, kind, item.language, site)?.id === item.id;
					const button = entry(item.name || translate("sourceComments.untitled"), {type: "item", id: item.id}, current, used, item.site !== undefined);
					button.dataset.id = item.id;
					children.push(button);
				}
			}
			const add = h("button", {
				type: "button",
				className: "snippet-new",
				textContent: translate("sourceComments.new"),
				title: "Alt+N",
				onclick: () => onSelect({type: "draft"}),
			});
			element.replaceChildren(...children, add);
		},
	};
}
