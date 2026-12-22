import type {Translate} from "@catalog/messages";
import {languageCatalog} from "@catalog/tables";
import {ALL_LANGUAGES, selectedSnippetId, type Snippet, type SnippetKind, type Snippets} from "@domain/source/snippets";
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
	/** この問題だけの内容を出すタブか（表示中のサイトのとき）。 */
	readonly current: boolean;
	readonly task: string;
	readonly selection: Selection;
};

type SnippetList = {
	readonly element: HTMLElement;
	/** 閉じている間は、一覧のボタンも差分の判定に使う情報も残さない。 */
	clear(): void;
	render(view: ListView): void;
};

/** 一覧に必要な項目だけを持ち、大きな本文は保持しない。問題専用の行には ID と見出しがない。 */
type Row = {id: string | null; heading: string | null; label: string; used: boolean; siteOnly: boolean};

function rowsOf({snippets, kind, site, current, task}: ListView, translate: Translate): Row[] {
	const groups = new Map<string, Snippet[]>();
	for (const item of snippets.items) {
		if (item.kind !== kind || (item.site && item.site !== site)) continue;
		const group = groups.get(item.language);
		if (group) group.push(item);
		else groups.set(item.language, [item]);
	}
	const rows: Row[] = [];
	if (kind !== "template" && current && snippets.overrides[kind][task]) {
		rows.push({id: null, heading: null, label: translate("sourceComments.overrideEntry"), used: true, siteOnly: false});
	}
	const append = (language: string, heading: string): void => {
		const group = groups.get(language);
		if (!group) return;
		const used = selectedSnippetId(snippets, kind, language, site);
		for (const item of group) {
			rows.push({
				id: item.id, heading: item === group[0] ? heading : null,
				label: item.name || translate("sourceComments.untitled"), used: used === item.id, siteOnly: item.site !== undefined,
			});
		}
	};
	append(ALL_LANGUAGES, translate("sourceComments.allLanguages"));
	for (const {id, name} of languageCatalog.families) append(id, name);
	return rows;
}

function sameRow(a: Row, b: Row): boolean {
	return a.id === b.id && a.heading === b.heading && a.label === b.label && a.used === b.used && a.siteOnly === b.siteOnly;
}

/** そのサイトで使える内容（専用と共通）を、言語ごとに並べる。 */
export function createSnippetList({translate, onSelect}: ListOptions): SnippetList {
	const element = h("nav", {className: "snippet-list"});

	let previous: Row[] = [];
	const buttons = new Map<string | null, HTMLButtonElement>();
	let selected: HTMLButtonElement | undefined;

	const entry = ({id, label, used, siteOnly}: Row): HTMLButtonElement => {
		const selection: Selection = id === null ? {type: "override"} : {type: "item", id};
		const button = h(
			"button",
			{type: "button", className: "snippet-entry", onclick: () => onSelect(selection)},
			h("span", {className: "snippet-entry-name", textContent: label}),
			...siteOnly ? [h("span", {className: "snippet-site-only", textContent: translate("sourceComments.siteOnly")})] : [],
			...used ? [h("span", {className: "snippet-used", textContent: translate("sourceComments.used")})] : [],
		);
		button.setAttribute("aria-current", "false");
		if (id !== null) button.dataset.id = id;
		buttons.set(id, button);
		return button;
	};

	const add = h("button", {
		type: "button",
		className: "snippet-new",
		textContent: translate("sourceComments.new"),
		title: "Alt+N",
		onclick: () => onSelect({type: "draft"}),
	});
	element.append(add);
	const rebuild = (rows: Row[]): void => {
		buttons.clear();
		selected = undefined;
		const children: HTMLElement[] = [];
		for (const row of rows) {
			if (row.heading !== null) children.push(h("h4", {textContent: row.heading}));
			children.push(entry(row));
		}
		element.replaceChildren(...children, add);
		previous = rows;
	};

	return {
		element,
		clear: () => rebuild([]),
		render(view: ListView): void {
			const rows = rowsOf(view, translate);
			if (rows.length !== previous.length || rows.some((row, i) => !sameRow(row, previous[i]!))) rebuild(rows);
			const {selection} = view;
			const next = selection.type === "draft" ? undefined : buttons.get(selection.type === "item" ? selection.id : null);
			if (next === selected) return;
			selected?.setAttribute("aria-current", "false");
			next?.setAttribute("aria-current", "true");
			selected = next;
		},
	};
}
