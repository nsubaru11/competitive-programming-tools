import {languageCatalog} from "@catalog/tables";
import type {Translate} from "@catalog/messages";
import {ALL_LANGUAGES, isUsed, type SnippetKind, type Snippets} from "@domain/source/snippets";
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
	readonly task: string;
	readonly selection: Selection;
};

export function languageName(translate: Translate, language: string): string {
	if (language === ALL_LANGUAGES) return translate("sourceComments.allLanguages");
	return languageCatalog.families.find(({id}) => id === language)?.name ?? language;
}

/** 登録した内容を言語ごとに並べる。 */
export function createSnippetList({translate, onSelect}: ListOptions) {
	const element = h("nav", {className: "snippet-list"});

	const entry = (label: string, selection: Selection, current: boolean, used: boolean): HTMLButtonElement => {
		const button = h(
			"button",
			{type: "button", className: "snippet-entry", onclick: () => onSelect(selection)},
			h("span", {className: "snippet-entry-name", textContent: label}),
			...used ? [h("span", {className: "snippet-used", textContent: translate("sourceComments.used")})] : [],
		);
		button.setAttribute("aria-current", String(current));
		return button;
	};

	return {
		element,
		render({snippets, kind, task, selection}: ListView): void {
			const children: HTMLElement[] = [];
			if (kind !== "template" && snippets.overrides[kind][task]) {
				children.push(entry(translate("sourceComments.overrideEntry"), {type: "override"}, selection.type === "override", true));
			}
			const items = snippets.items.filter((item) => item.kind === kind);
			// すべての言語を先頭に、残りは言語の一覧の順に並べる
			const languages = [ALL_LANGUAGES, ...languageCatalog.families.map(({id}) => id)];
			for (const language of languages) {
				const group = items.filter((item) => item.language === language);
				if (group.length === 0) continue;
				children.push(h("h4", {textContent: languageName(translate, language)}));
				for (const item of group) {
					const current = selection.type === "item" && selection.id === item.id;
					const button = entry(item.name || translate("sourceComments.untitled"), {type: "item", id: item.id}, current, isUsed(snippets, item));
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
