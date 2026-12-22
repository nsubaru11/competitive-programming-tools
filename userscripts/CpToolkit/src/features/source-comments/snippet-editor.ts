import type {MessageKey, Translate} from "@catalog/messages";
import {languageCatalog} from "@catalog/tables";
import {ALL_LANGUAGES, type SnippetDraft, type SnippetKind} from "@domain/source/snippets";
import {h} from "@ui/element";
import {commentChoices, commentFields, type CommentFormat, commentFormatOf} from "./comment-format";
import type {Selection} from "./snippet-list";

/** サイトを限らないことを表す、選択欄の値。 */
export const ALL_SITES = "all";

export type EditorValues = Omit<SnippetDraft, "kind" | "site"> & {
	/** 使うサイトの ID か {@link ALL_SITES}。 */
	readonly site: string;
};

export type EditorView = EditorValues & {
	readonly kind: SnippetKind;
	readonly type: Selection["type"];
	readonly used: boolean;
	/** この問題だけの内容を作れるか。 */
	readonly canOverride: boolean;
};

type EditorActions = {
	/** 入力が変わったが、まだ保存していない。 */
	readonly onInput: () => void;
	/** 入力欄を確定した。 */
	readonly onCommit: () => void;
	readonly onUse: (used: boolean) => void;
	readonly onDuplicate: () => void;
	readonly onDelete: () => void;
	readonly onOverride: () => void;
	readonly onRevert: () => void;
};

type EditorOptions = EditorActions & {
	readonly translate: Translate;
	readonly sites: readonly {readonly id: string; readonly name: string}[];
};

const PLACEHOLDERS: Readonly<Record<SnippetKind, MessageKey>> = {
	template: "sourceComments.templatePlaceholder",
	header: "sourceComments.placeholder",
	footer: "sourceComments.placeholder",
};

/** Tab キーで字下げを入力する。フォーカスは Shift+Tab で前に戻せる。 */
function insertTab(textarea: HTMLTextAreaElement, event: KeyboardEvent): void {
	if (event.key !== "Tab" || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
	event.preventDefault();
	// execCommand は、元に戻す操作の対象になる。使えなければ値を直接書き換える
	if (document.execCommand?.("insertText", false, "\t")) return;
	textarea.setRangeText("\t", textarea.selectionStart, textarea.selectionEnd, "end");
	textarea.dispatchEvent(new Event("input"));
}

type SnippetEditor = {
	readonly element: HTMLElement;
	show(view: EditorView): void;
	/** 入力中の値を変えずに、使える操作だけを合わせ直す。 */
	showControls(view: EditorView): void;
	read(): EditorValues;
	focus(): void;
	clear(): void;
	/** 使える変数はサイトで違うので、開いているタブに合わせる。 */
	setVariables(text: string): void;
};

/** 選んだ内容を編集する欄。 */
export function createSnippetEditor(options: EditorOptions): SnippetEditor {
	const {translate, onInput, onCommit} = options;
	const name = h("input", {type: "text", className: "snippet-name", placeholder: translate("sourceComments.name"), spellcheck: false});
	name.setAttribute("aria-label", translate("sourceComments.name"));
	const language = h("select", {className: "snippet-language"});
	language.setAttribute("aria-label", translate("sourceComments.language"));
	const site = h("select", {className: "snippet-site"});
	site.setAttribute("aria-label", translate("sourceComments.site"));
	site.append(
		h("option", {value: ALL_SITES, textContent: translate("sourceComments.allSites")}),
		...options.sites.map(({id, name: textContent}) => h("option", {value: id, textContent})),
	);
	const textarea = h("textarea", {className: "snippet-text", spellcheck: false, wrap: "off"});
	textarea.addEventListener("keydown", event => insertTab(textarea, event));

	const checkbox = (className: string, label: MessageKey, onChange: (checked: boolean) => void) => {
		const input = h("input", {type: "checkbox", className, onchange: () => onChange(input.checked)});
		return {element: h("label", {}, input, translate(label)), input};
	};
	const use = checkbox("snippet-use", "sourceComments.use", options.onUse);
	const format = h("select", {className: "snippet-format"});
	const formatField = h("label", {}, translate("sourceComments.format"), format);
	/** 選んだ形式。その言語で選べないときは行ごとに表示し、言語を戻せば元の指定になるように覚えておく。 */
	let chosen: CommentFormat = "line";
	format.addEventListener("input", () => {
		chosen = format.value as CommentFormat;
	});
	for (const field of [name, textarea, language, site, format]) {
		field.addEventListener("input", onInput);
	}
	for (const field of [name, textarea, language, site, format]) field.addEventListener("change", onCommit);

	const button = (className: string, label: MessageKey, onclick: () => void) => {
		return h("button", {type: "button", className, textContent: translate(label), onclick});
	};
	const duplicate = button("snippet-duplicate", "sourceComments.duplicate", options.onDuplicate);
	const remove = button("snippet-delete", "sourceComments.remove", options.onDelete);
	const override = button("snippet-override", "sourceComments.override", options.onOverride);
	const revert = button("snippet-revert", "sourceComments.revert", options.onRevert);
	const note = h("p", {className: "snippet-note", textContent: translate("sourceComments.overrideNote")});

	const header = h("div", {className: "snippet-row snippet-header"}, name, language, site);
	const checks = h("div", {className: "snippet-row"}, use.element, formatField);
	const actions = h("div", {className: "snippet-row"}, duplicate, remove, override, revert);
	const variables = h("p", {className: "snippet-help"});

	let formatFamily: string | undefined;
	const setFormats = (family: string): void => {
		if (formatFamily !== family) {
			const choices = commentChoices(translate, family === ALL_LANGUAGES ? null : family);
			format.replaceChildren(...choices.map(({value, label}) => h("option", {value, textContent: label})));
			formatFamily = family;
		}
		format.value = chosen;
		if (!format.value) format.value = "line";
	};
	// 名前も本文も空の新規項目では保存が走らないので、言語を選んだ時点で切り替える。
	language.addEventListener("input", () => setFormats(language.value));
	let hasAllLanguages: boolean | undefined;
	const setLanguages = (kind: SnippetKind): void => {
		if (hasAllLanguages === (kind !== "template")) return;
		hasAllLanguages = kind !== "template";
		const choices = languageCatalog.families.map(({id, name}) => h("option", {value: id, textContent: name}));
		if (hasAllLanguages) choices.unshift(h("option", {value: ALL_LANGUAGES, textContent: translate("sourceComments.allLanguages")}));
		language.replaceChildren(...choices);
	};

	return {
		element: h("div", {className: "snippet-editor"}, note, header, textarea, checks, actions, variables),
		show(view: EditorView): void {
			setLanguages(view.kind);
			name.value = view.name;
			language.value = view.language;
			site.value = view.site;
			textarea.value = view.text;
			textarea.placeholder = translate(PLACEHOLDERS[view.kind]);
			chosen = commentFormatOf(view);
			setFormats(view.language);
			this.showControls(view);
		},
		showControls({kind, type, used, canOverride}: EditorView): void {
			const isOverride = type === "override";
			note.hidden = !isOverride;
			header.hidden = isOverride;
			use.element.hidden = type !== "item";
			use.input.checked = used;
			formatField.hidden = kind === "template";
			duplicate.hidden = type !== "item";
			remove.hidden = type !== "item";
			override.hidden = !canOverride;
			revert.hidden = !isOverride;
		},
		read(): EditorValues {
			return {
				name: name.value.trim(),
				language: language.value,
				site: site.value,
				text: textarea.value,
				...commentFields(chosen),
			};
		},
		focus: (): void => textarea.focus(),
		clear(): void {
			name.value = "";
			textarea.value = "";
		},
		setVariables(text: string): void {
			variables.textContent = text;
		},
	};
}
