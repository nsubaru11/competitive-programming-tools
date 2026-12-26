import {sleep} from "@cp-tools/shared";
import type {SubmissionTarget} from "@domain/page/route";
import type {CodeEditor, CodeEditorLocator, EditorLookup} from "@application/ports/code-editor";
import {watchDomChanges} from "./dom-changes";
import {type AceEditor, type AceFold, type CodeMirrorContent, type CodeMirrorView, type MonacoEditor, pageGlobals} from "./globals";
import {followingEditor, liveEditor, type RichEditor} from "./live-editor";

const EDITOR_FAMILIES: Readonly<Record<string, string>> = {
	python: "python3", csharp: "csharp", sh: "bash", shell: "bash",
	golang: "go", kotlin: "kotlin", java: "java", cpp: "cpp", c: "c",
	javascript: "javascript", typescript: "typescript", rust: "rust", ruby: "ruby",
	php: "php", swift: "swift", scala: "scala", haskell: "haskell", ocaml: "ocaml",
};
const DEFAULT_TIMEOUT_MS = 30_000;
const MIN_PASTED_LENGTH = 30;

class AceCodeEditor implements CodeEditor {
	private readonly editor: AceEditor;

	constructor(editor: AceEditor) {
		this.editor = editor;
	}

	get source(): object { return this.editor; }

	getValue(): string {
		return this.editor.getValue();
	}

	setValue(value: string): void {
		this.editor.getSession().setValue(value);
	}

	isJava(): boolean {
		return this.languageFamily() === "java";
	}

	languageFamily(): string | null {
		const mode = this.editor.getSession().getMode().$id?.split("/").at(-1) ?? "";
		return EDITOR_FAMILIES[mode] ?? null;
	}

	commentFamily(): string | null {
		return this.editor.getSession().getMode().$id === "ace/mode/c_cpp" ? "cpp" : this.languageFamily();
	}

	identity(): object { return this.editor.getSession(); }

	onLanguageChange(listener: () => void): void {
		this.editor.getSession().on("changeMode", listener);
	}

	isReadOnly(): boolean {
		return this.editor.getReadOnly();
	}

	setWritable(): void {
		this.editor.setReadOnly(false);
	}

	onPaste(listener: Parameters<CodeEditor["onPaste"]>[0]): void {
		this.editor.on("paste", ({text}) => listener(text, sleep(0)));
	}

	onChange(listener: () => void): void {
		this.editor.getSession().on("change", listener);
	}

	foldTopLevel(): void {
		const session = this.editor.getSession();
		const rows = session.getLength();
		for (let row = 0; row < rows; row++) {
			if (session.getFoldWidget(row) !== "start") continue;
			const range = session.getFoldWidgetRange(row) as AceFold | null;
			if (!range || range.end.row <= row) continue;
			try {
				session.addFold("...", range);
			} catch {
				// すでに折りたたんであるブロックはそのままにする
			}
			// ブロックの中は入れ子なので飛ばす
			row = range.end.row;
		}
	}

	foldAtCursor(): boolean {
		const session = this.editor.getSession();
		const row = this.editor.getCursorPosition().row;
		const folded = new Set(session.getAllFolds().map(fold => fold.start.row));
		// カーソルの行から上へ、カーソルの行まで続くブロックを探す
		for (let start = row; start >= 0; start--) {
			if (folded.has(start) || session.getFoldWidget(start) !== "start") continue;
			const range = session.getFoldWidgetRange(start) as AceFold | null;
			if (!range || range.end.row < row) continue;
			try {
				session.addFold("...", range);
				break;
			} catch {
				// 既存の折りたたみと重なるブロックは、さらに外側を探す
			}
		}
		return true;
	}

	unfoldAtCursor(): boolean {
		const session = this.editor.getSession();
		const row = this.editor.getCursorPosition().row;
		const folds = session.getAllFolds().filter(fold => fold.start.row <= row && row <= fold.end.row);
		const innermost = folds.reduce<AceFold | null>((inner, fold) => !inner || fold.start.row > inner.start.row ? fold : inner, null);
		if (innermost) session.expandFold(innermost);
		return true;
	}
}

class MonacoCodeEditor implements CodeEditor {
	private readonly editor: MonacoEditor;

	constructor(editor: MonacoEditor) {
		this.editor = editor;
	}

	get source(): object { return this.editor; }

	private get model() {
		const model = this.editor.getModel();
		if (!model) throw new Error("Monaco model is not available.");
		return model;
	}

	getValue(): string {
		return this.model.getValue();
	}

	setValue(value: string): void {
		this.model.setValue(value);
	}

	isJava(): boolean {
		return this.model.getLanguageId() === "java";
	}

	languageFamily(): string | null {
		return EDITOR_FAMILIES[this.model.getLanguageId()] ?? null;
	}

	isReadOnly(): boolean {
		return this.editor.getRawOptions?.().readOnly ?? false;
	}

	identity(): object | null { return this.editor.getModel(); }

	onLanguageChange(listener: () => void): void { this.editor.onDidChangeModelLanguage?.(listener); }

	setWritable(): void {
	}

	onPaste(listener: (pasted: string) => void): void {
		try {
			this.editor.onDidPaste(({range}) => listener(this.model.getValueInRange(range)));
		} catch {
			// onDidPaste がない版では、まとまった入力を貼り付けとして扱う
			this.model.onDidChangeContent(({isFlush, changes}) => {
				const text = changes[0]?.text ?? "";
				if (!isFlush && changes.length === 1 && text.length >= MIN_PASTED_LENGTH) listener(text);
			});
		}
	}

	onChange(listener: () => void): void {
		this.model.onDidChangeContent(listener);
	}

	foldTopLevel(): void {
		this.runAction("editor.foldLevel1");
	}

	foldAtCursor(): boolean {
		return this.runAction("editor.fold");
	}

	unfoldAtCursor(): boolean {
		return this.runAction("editor.unfold");
	}

	private runAction(id: string): boolean {
		const action = this.editor.getAction(id);
		if (!action) return false;
		void action.run().catch(() => undefined);
		return true;
	}
}

function richEditor(target: SubmissionTarget): RichEditor | null {
	const page = pageGlobals();
	if (target.editor === "monaco") {
		const writable = (page.monaco?.editor.getEditors() ?? []).filter(editor => editor.getModel() && !editor.getRawOptions?.().readOnly);
		const editor = writable.find(candidate => candidate.getDomNode?.()?.closest("form")) ?? (writable.length === 1 ? writable[0] : null);
		return editor?.getModel() ? new MonacoCodeEditor(editor) : null;
	}
	const element = target.editorElements.map(selector => document.querySelector(selector)).find(found => found);
	if (target.editor === "codemirror") {
		const content = page.document?.querySelector<CodeMirrorContent>(target.editorElements.join(","));
		const view = content?.cmTile?.view;
		return view ? new NativeSourceEditor(content, view) : null;
	}
	if (!page.ace || !element) return null;
	try {
		return new AceCodeEditor(page.ace.edit(element));
	} catch {
		return null;
	}
}

class NativeSourceEditor implements CodeEditor {
	private readonly element: Element;
	private readonly view: CodeMirrorView | undefined;

	constructor(element: Element, view?: CodeMirrorView) {
		this.element = element;
		this.view = view;
	}

	get source(): object { return this.view ?? this.element; }

	getValue(): string {
		return this.view?.state.doc.toString() ?? (this.element as HTMLTextAreaElement).value;
	}

	setValue(value: string): void {
		if (this.view) this.view.dispatch({changes: {from: 0, to: this.view.state.doc.length, insert: value}});
		else {
			(this.element as HTMLTextAreaElement).value = value;
			this.element.dispatchEvent(new Event("input", {bubbles: true}));
		}
	}

	isJava(): boolean { return false; }

	identity(): object { return this.view ?? this.element; }

	isReadOnly(): boolean { return this.element instanceof HTMLTextAreaElement && (this.element.readOnly || this.element.disabled); }

	setWritable(): void { if (this.element instanceof HTMLTextAreaElement) this.element.readOnly = false; }

	foldTopLevel(): void {}

	onChange(listener: () => void): void { this.element.addEventListener("input", listener); }

	onPaste(listener: Parameters<CodeEditor["onPaste"]>[0]): void {
		this.element.addEventListener("paste", event => {
			if (event instanceof ClipboardEvent && event.clipboardData) listener(event.clipboardData.getData("text/plain"), sleep(0));
		});
	}
}

/** リッチエディタとテキスト欄を切り替えられるページ。操作ごとに実際の入力先を読む。 */
function findEditor(target: SubmissionTarget, signal: AbortSignal): CodeEditor | null {
	if (target.replacesEditor) return followingEditor(() => richEditor(target), signal);
	if (!target.textarea) return richEditor(target);
	const textareaSelector = target.textarea;
	const selector = [...target.editorElements, textareaSelector].join(",");
	const current = (): CodeEditor | null => {
		const plain = document.querySelector<HTMLTextAreaElement>(textareaSelector);
		if (plain && (plain === document.activeElement || plain.offsetParent !== null
			|| document.querySelector(".btn-toggle-editor.active"))) return new NativeSourceEditor(plain);
		return richEditor(target) ?? (plain && new NativeSourceEditor(plain));
	};
	if (!current()) return null;
	return liveEditor(current, {
		onLanguageChange: listener => richEditor(target)?.onLanguageChange?.(listener),
		onChange: listener => current()?.onChange(listener),
		onPaste(listener) {
			document.addEventListener("paste", event => {
				if (event.target instanceof Element && event.target.closest(selector) && event.clipboardData) {
					listener(event.clipboardData.getData("text/plain"), sleep(0));
				}
			}, true);
		},
	});
}

/** ページのエディタを探す。まだ無ければ、現れるかタイムアウトするまで待つ。 */
export class PageCodeEditorLocator implements CodeEditorLocator {
	private readonly judgeId: string | undefined;
	/** 同じ条件の探索は1本にまとめ、ページ全体の監視を重ねない。見つからなかった結果は残さない。 */
	private readonly lookups = new Map<string, Promise<CodeEditor | null>>();
	/** 探索と、作り直されるエディタを追うためのページの監視を止める。 */
	private readonly disposal = new AbortController();

	constructor(judgeId?: string) {
		this.judgeId = judgeId;
	}

	locate(target: SubmissionTarget, {
		timeoutMs = DEFAULT_TIMEOUT_MS,
		delayMs = 0,
	}: EditorLookup = {}): Promise<CodeEditor | null> {
		// AtCoder は未ログインなら提出欄がない。ログイン情報がまだ読めないときは通常どおり待つ。
		if (this.judgeId === "atcoder" && pageGlobals().userScreenName === "") return Promise.resolve(null);
		const key = JSON.stringify([target, timeoutMs, delayMs]);
		const shared = this.lookups.get(key);
		if (shared) return shared;
		const pending = this.search(target, timeoutMs, delayMs);
		this.lookups.set(key, pending);
		void pending.then(editor => {
			if (!editor) this.lookups.delete(key);
		});
		return pending;
	}

	/** 探索をやめ、見つけたエディタを追う監視も止める。 */
	dispose(): void {
		this.disposal.abort();
	}

	private async search(target: SubmissionTarget, timeoutMs: number, delayMs: number): Promise<CodeEditor | null> {
		if (delayMs > 0) await sleep(delayMs);
		const {signal} = this.disposal;
		const find = (): CodeEditor | null => signal.aborted ? null : findEditor(target, signal);
		const editor = find();
		if (editor || signal.aborted) return editor;

		const {promise, resolve} = Promise.withResolvers<CodeEditor | null>();
		const stop = watchDomChanges(() => {
			const found = find();
			if (found) resolve(found);
		}, signal);
		const abort = (): void => resolve(null);
		signal.addEventListener("abort", abort, {once: true});
		// 問題のページ以外で読み込まれ、後から問題へ移るサイトでは、エディタが現れるまで待つ。
		// 見えていないタブには変化が知らされないので、打ち切る前にもう一度探す
		const timer = target.replacesEditor ? undefined : setTimeout(() => resolve(find()), timeoutMs);
		const found = await promise;
		stop();
		signal.removeEventListener("abort", abort);
		clearTimeout(timer);
		return found;
	}
}
