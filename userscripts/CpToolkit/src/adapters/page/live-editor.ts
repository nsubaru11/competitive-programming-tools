import type {CodeEditor} from "@application/ports/code-editor";

/** サイトのエディタ。source は、作り直されたかを見分けるための、元の部品。 */
export type RichEditor = CodeEditor & {readonly source: object};

type EditorEvents = Pick<CodeEditor, "onLanguageChange" | "onChange" | "onPaste">;

/** 操作のたびに current で入力先を読むエディタ。イベントの受け取り方は events で指定する。 */
export function liveEditor(current: () => CodeEditor | null, events: EditorEvents): CodeEditor {
	return {
		getValue: () => current()?.getValue() ?? "",
		setValue: (value) => current()?.setValue(value),
		isJava: () => current()?.isJava() ?? false,
		languageFamily: () => current()?.languageFamily?.() ?? null,
		commentFamily: () => current()?.commentFamily?.() ?? null,
		identity: () => current()?.identity?.() ?? null,
		isReadOnly: () => current()?.isReadOnly() ?? true,
		setWritable: () => current()?.setWritable(),
		foldTopLevel: () => current()?.foldTopLevel(),
		foldAtCursor: () => current()?.foldAtCursor?.() ?? false,
		unfoldAtCursor: () => current()?.unfoldAtCursor?.() ?? false,
		...events,
	};
}

/** 問題を移るとエディタが作り直されるサイト。イベントは、作り直されたエディタに受け取り口を付け直す。 */
export function followingEditor(current: () => RichEditor | null): CodeEditor | null {
	if (!current()) return null;
	const follow = (attach: (editor: CodeEditor) => void): void => {
		const attached = new WeakSet<object>();
		const check = (): void => {
			const editor = current();
			if (!editor || attached.has(editor.source)) return;
			attached.add(editor.source);
			attach(editor);
		};
		check();
		new MutationObserver(check).observe(document.body, {childList: true, subtree: true});
	};
	return liveEditor(current, {
		onLanguageChange: (listener) => follow((editor) => editor.onLanguageChange?.(listener)),
		onChange: (listener) => follow((editor) => editor.onChange(listener)),
		onPaste: (listener) => follow((editor) => editor.onPaste(listener)),
	});
}
