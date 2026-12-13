import type {MessageKey, Translate} from "@catalog/messages";
import {effectiveAffix, SNIPPET_KINDS, type SnippetKind, type Snippets} from "@domain/source/snippets";
import type {SnippetStore} from "@application/source/snippet-store";
import {createModal} from "@ui/dialog/modal";
import {h} from "@ui/element";
import {comboOf, suspendShortcuts} from "@ui/shortcuts";
import {showToast, type Toast} from "@ui/toast/toast";
import {PAGE_BUTTON_CLASS} from "@ui/button/page-button";
import {createSnippetSession} from "./session";
import {createSnippetEditor} from "./snippet-editor";
import {createSnippetList, type Selection} from "./snippet-list";
import css from "./source-comments.css" with {type: "text"};

const TAB_LABELS: Readonly<Record<SnippetKind, MessageKey>> = {
	template: "sourceComments.tabTemplate",
	header: "sourceComments.tabHeader",
	footer: "sourceComments.tabFooter",
};
const TOAST_DURATION_MS = 10_000;

type PanelOptions = {
	readonly store: SnippetStore;
	readonly translate: Translate;
	readonly task: () => string;
	/** 編集欄の言語の種類。分からなければ null。 */
	readonly language: () => string | null;
	/** テンプレートを使うか。使わなければ、ヘッダーとフッターだけを扱う。 */
	readonly templates: boolean;
	/** 保存した内容に指定がないときの、複数行コメントの既定。 */
	readonly defaultMultiline: boolean;
	/** 通知の表示先の設定。 */
	readonly notification: Toast["place"];
	/** 保存した内容が変わった。 */
	readonly onChange: () => void;
	readonly onInsertTemplate: (text: string) => void;
	/** ヘッダーとフッターを、今のコードへ反映する。 */
	readonly onApply: () => void;
};

export type CommentPanel = {
	/** 入力画面を開くボタン。 */
	readonly button: HTMLElement;
	/** 問題や言語が変わったときに、ボタンの表示を合わせる。 */
	reload(): void;
	setUnsupported(unsupported: boolean): void;
};

/** テンプレート、ヘッダー、フッターの管理画面と、それを開くボタン。内容を付ける問題ではボタンの色を変える。 */
export function createCommentPanel(options: PanelOptions): CommentPanel {
	const {store, translate, task, templates, defaultMultiline, onChange} = options;
	const kinds = SNIPPET_KINDS.filter((kind) => templates || kind !== "template");
	const title: MessageKey = templates ? "sourceComments.panel" : "sourceComments.panelAffixOnly";
	const modal = createModal({title: translate(title), closeLabel: translate("settings.close"), css});
	/** 入力中で、まだ保存していない。 */
	let dirty = false;

	const button = h("button", {
		type: "button",
		className: `btn btn-default btn-sm cp-template ${PAGE_BUTTON_CLASS}`,
		textContent: translate(title),
		onclick: () => open(),
	});
	const updateButton = (): void => {
		const snippets = store.read();
		const filled = (["header", "footer"] as const).some((slot) => effectiveAffix(snippets, slot, task(), options.language())?.text.trim());
		button.classList.toggle("btn-info", filled);
		button.classList.toggle("btn-default", !filled);
	};

	const status = h("span", {className: "snippet-status"});
	status.setAttribute("role", "status");
	const setStatus = (key: MessageKey | null): void => {
		status.textContent = key === null ? "" : translate(key);
	};
	const warning = h("span", {className: "comment-warning", textContent: translate("sourceComments.unsupported"), hidden: true});
	const hint = h("span", {className: "snippet-hint"});
	const primary = h("button", {type: "button", className: "primary", onclick: () => run()});
	const tabs = kinds.map((value) => {
		const tab = h("button", {type: "button", textContent: translate(TAB_LABELS[value]), onclick: () => showTab(value)});
		tab.dataset.tab = value;
		return tab;
	});

	const session = createSnippetSession({
		store, task, language: options.language,
		onWrite() {
			setStatus("sourceComments.saved");
			updateButton();
			onChange();
		},
	}, kinds[0]!);

	const renderList = (snippets: Snippets): void => list.render({snippets, kind: session.kind, task: task(), selection: session.selection});
	const show = (): void => {
		const snippets = store.read();
		const {kind} = session;
		for (const tab of tabs) tab.setAttribute("aria-selected", String(tab.dataset.tab === kind));
		renderList(snippets);
		editor.show(session.view(snippets));
		primary.textContent = translate(kind === "template" ? "sourceComments.insert" : "sourceComments.apply");
		hint.textContent = translate(kind === "template" ? "sourceComments.insertHint" : "sourceComments.applyHint");
		dirty = false;
	};

	/** 入力中の内容を保存する。入力欄は作り直さない(操作の途中で欄が変わらないようにする)。 */
	const commit = (): void => {
		if (!dirty) return;
		dirty = false;
		if (!session.save(editor.read())) return setStatus(null);
		const snippets = store.read();
		renderList(snippets);
		editor.showControls(session.view(snippets));
	};

	const select = (next: Selection): void => {
		commit();
		session.select(next);
		show();
		if (next.type === "draft") editor.focus();
	};
	const showTab = (next: SnippetKind): void => {
		commit();
		session.showTab(next);
		show();
	};

	/** 入力中の内容を捨ててから、削除などの操作をする。 */
	const discard = (action: () => void): void => {
		dirty = false;
		action();
		show();
	};

	const list = createSnippetList({translate, onSelect: select});
	const editor = createSnippetEditor({
		translate,
		defaultMultiline,
		onInput() {
			dirty = true;
			setStatus("sourceComments.unsaved");
		},
		onCommit: () => commit(),
		onUse(used) {
			commit();
			session.use(used);
			show();
		},
		onDuplicate() {
			commit();
			session.duplicate(translate("sourceComments.untitled"));
			show();
		},
		onDelete() {
			if (editor.read().text.trim() && !window.confirm(translate("sourceComments.removeConfirm"))) return;
			discard(() => session.remove());
		},
		onOverride() {
			commit();
			session.override(editor.read());
			show();
		},
		onRevert() {
			if (editor.read().text.trim() && !window.confirm(translate("sourceComments.revertConfirm"))) return;
			discard(() => session.revert());
		},
	});

	/** 画面の主な操作。テンプレートは挿入し、ヘッダーとフッターは今のコードへ反映する。 */
	const run = (): void => {
		commit();
		if (session.kind !== "template") {
			options.onApply();
			modal.close();
			return;
		}
		const {text} = editor.read();
		if (!text.trim()) return;
		modal.close();
		options.onInsertTemplate(text);
	};

	modal.body.append(
		h("div", {className: "snippet-tabs", role: "tablist"}, ...tabs),
		h("div", {className: "snippet-layout"}, list.element, editor.element),
	);
	modal.footer.append(status, warning, h("span", {className: "comment-spacer"}), hint, primary);

	// ボタンを押しても入力欄のフォーカスを移さない。移ると、保存による描き直しで、押したボタンが入れ替わることがある
	modal.element.addEventListener("mousedown", (event) => {
		if (event.target instanceof Element && event.target.closest("button")) event.preventDefault();
	});
	modal.element.addEventListener("keydown", (event) => {
		// 画面の中の操作を、サイトのキー操作に渡さない
		event.stopPropagation();
		if (event.isComposing) return;
		const combo = comboOf(event).replace(/^Cmd\+/, "Ctrl+");
		const tab = /^Alt\+([1-3])$/.exec(combo);
		if (combo === "Ctrl+Enter") run();
		else if (combo === "Ctrl+S") {
			commit();
			setStatus("sourceComments.saved");
		} else if (combo === "Alt+N") select({type: "draft"});
		else if (tab) {
			const next = kinds[Number(tab[1]) - 1];
			if (next) showTab(next);
		} else return;
		event.preventDefault();
	});

	let resumeShortcuts: (() => void) | null = null;
	modal.element.addEventListener("close", () => {
		commit();
		resumeShortcuts?.();
		resumeShortcuts = null;
	});
	const open = (): void => {
		if (modal.element.open) return;
		session.reload();
		setStatus(null);
		show();
		// サイトと同じ組み合わせ(Ctrl+Enter など)が、画面の裏で実行されないようにする
		resumeShortcuts = suspendShortcuts();
		modal.open();
	};

	updateButton();
	return {
		button,
		reload: updateButton,
		setUnsupported(unsupported) {
			if (unsupported && warning.hidden) {
				showToast({
					place: options.notification,
					title: translate("sourceComments.notInserted"),
					detail: translate("sourceComments.unsupported"),
					tone: "warning",
					durationMs: TOAST_DURATION_MS,
				});
			}
			warning.hidden = !unsupported;
		},
	};
}
