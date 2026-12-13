import {normalizeNewlines} from "@atcoder-tools/shared";
import {languageCatalog} from "@catalog/tables";
import {commentSyntaxOf} from "@domain/execution/language";
import {SUBMISSION_ROUTES} from "@domain/page/route";
import {option, sharedAcrossSites} from "@domain/settings/option";
import {featureToastPlaceOption} from "@domain/settings/toast-place";
import {type CommentStyle, fillVariables, isWholeCode, toComment} from "@domain/source/comment";
import {type AffixKind, effectiveAffix, isAutoInsert, selectedSnippet, type SnippetBody} from "@domain/source/snippets";
import {LocalRunnerError} from "@application/execution/local-runner";
import {defineFeature} from "@application/feature/definition";
import {EDITOR_SETUP_DELAY_MS} from "@application/ports/code-editor";
import type {PasteContext, PasteStep} from "@application/source/paste-pipeline";
import {SnippetStore} from "@application/source/snippet-store";
import {showActionWarning} from "@ui/toast/toast";
import {codeToolAnchor, placeCodeTool} from "@ui/button/code-tools";
import {createBlockComposer, type Slot} from "./blocks";
import {createCommentPanel} from "./panel";
import {problemVariables} from "./variables";

export const sourceComments = defineFeature({
	id: "source-comments",
	title: "sourceComments.title",
	description: "sourceComments.description",
	category: "category.submission",
	defaultEnabled: true,
	routes: SUBMISSION_ROUTES,
	phase: "ready",
	options: {
		runnerHeader: option.select("above", "sourceComments.runnerHeader", [
			{value: "above", label: "sourceComments.runnerHeaderAbove"},
			{value: "below", label: "sourceComments.runnerHeaderBelow"},
			{value: "none", label: "sourceComments.runnerHeaderNone"},
		]),
		// Local Runner の setheader と同じ規則の名前だけを受け付ける。空なら言語のヘッダーを使う
		runnerHeaderName: sharedAcrossSites(option.text("", "sourceComments.runnerHeaderName", {
			validate: (value) => value === "" || /^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(value),
			invalidMessage: "sourceComments.runnerHeaderNameInvalid",
		})),
		notification: featureToastPlaceOption,
	},
	async start(services) {
		const {options, judge, localRunner, editors, paste, state, translate, submissionForm} = services;
		const target = judge?.submission;
		if (!target) return;
		const site = judge.id;
		const form = await submissionForm(target);
		const lookup = {delayMs: EDITOR_SETUP_DELAY_MS};
		const editor = await editors.locate(target, lookup);
		if (!editor || editor.isReadOnly()) return;
		const submitButton = () => form.submitButton() as Element | null;
		if (!target.replacesEditor && !codeToolAnchor(target.codeTools) && !submitButton()) return;
		form.holdSubmitWhile(paste, () => showActionWarning({place: options.notification, title: translate("submissionHelper.submitChanged"), detail: ""}));
		const store = new SnippetStore(state);
		let contentRevision = 0;
		/** 自動で挿入した直後のコード。変えていなければ、言語や問題に合わせて入れ直せる。 */
		let autoInserted: string | null = null;

		const familyOf = (): string | null => form.language(editor)?.family ?? editor.commentFamily?.() ?? null;
		const syntaxOf = () => {
			const family = familyOf();
			return family ? commentSyntaxOf(languageCatalog, family) : null;
		};

		/** {url} などを、表示中の問題の情報に置き換える。 */
		const fill = (text: string): string => fillVariables(text, problemVariables(judge, form.task(), form.title()));

		const bodyOf = (slot: AffixKind): {readonly body: SnippetBody; readonly filled: string} | null => {
			const body = effectiveAffix(store.read(), slot, form.task(), familyOf(), site);
			const filled = body ? fill(body.text.trimEnd()) : "";
			return body && filled ? {body, filled} : null;
		};
		const commented = (filled: string, style: CommentStyle): string | null => {
			const syntax = syntaxOf();
			const comment = syntax && toComment(filled, syntax, style);
			return comment === null ? null : `${comment}\n`;
		};
		const render = (slot: AffixKind): string | null => {
			const found = bodyOf(slot);
			if (!found) return "";
			const {body, filled} = found;
			return body.commentOut ? commented(filled, body.multiline ? "block" : "line") : `${filled}\n`;
		};
		/** 同じ内容をほかの形式で書いたコメント。形式を変える前に付けた分を、置き換えるために使う。 */
		const variants = (slot: AffixKind): readonly string[] => {
			const found = bodyOf(slot);
			if (!found) return [];
			return (["line", "block"] as const).flatMap((style) => commented(found.filled, style) ?? []);
		};

		const order: Slot[] = options.runnerHeader === "above" ? ["runner", "header", "footer"] : ["header", "runner", "footer"];
		const blocks = createBlockComposer({order, render, variants, syntaxOf, onUnsupported: (unsupported) => panel.setUnsupported(unsupported)});

		const runnerHeader = async (): Promise<string> => {
			const language = form.language(editor);
			if (options.runnerHeader === "none" || !language?.family || !localRunner.isAvailable()) return "";
			const compiler = await localRunner.compilerFor(language);
			if (!compiler) return "";
			const header = (await localRunner.header(compiler, options.runnerHeaderName.trim() || true))?.trimEnd();
			return header ? `${normalizeNewlines(header)}\n\n` : "";
		};

		const process = async (code: string, context: PasteContext, refresh: boolean): Promise<string> => {
			let runner = "";
			try {
				runner = await runnerHeader();
			} catch (error) {
				if (error instanceof LocalRunnerError && error.status !== 0) {
					if (context.isCurrent() && error.notify !== false) showActionWarning({
						place: options.notification, title: translate("sourceComments.runnerHeaderFailed"), detail: error.message,
					});
					throw error;
				}
				if (!(error instanceof LocalRunnerError)) throw error;
			}
			if (!context.isCurrent()) return code;
			const result = blocks.compose(code, runner, refresh);
			context.onCommit(() => {
				blocks.markApplied();
				result.commit();
			});
			return result.code;
		};
		const key = () => JSON.stringify([form.contextKey(editor), contentRevision]);
		const manual: PasteStep = {order: 20, contextKey: key, transform: (code, ctx) => process(code, ctx, false)};
		const refresh = () => {
			contentRevision++;
			const result = blocks.compose(editor.getValue(), blocks.runner, true);
			if (result.code !== editor.getValue()) editor.setValue(result.code);
			result.commit();
		};

		/** エディタをテンプレートに置き換え、貼り付けと同じようにヘッダーとフッターを付ける。 */
		const insertTemplate = (text: string): Promise<boolean> => paste.apply(editor, {
			...manual,
			transform: (_code, ctx) => process(fill(text.endsWith("\n") ? text : `${text}\n`), ctx, false),
		});
		const isUntouched = (): boolean => autoInserted !== null && normalizeNewlines(editor.getValue()) === autoInserted;

		/** 空か、自動で挿入したままのエディタに、今の言語のテンプレートを入れる。入れなければ false。 */
		const autoInsert = (): boolean => {
			if (!isAutoInsert(store.read(), site) || (editor.getValue().trim() && !isUntouched())) return false;
			const family = familyOf();
			const template = family === null ? null : selectedSnippet(store.read(), "template", family, site);
			if (!template?.text.trim()) return false;
			void insertTemplate(template.text).then((inserted) => {
				if (inserted) autoInserted = normalizeNewlines(editor.getValue());
			});
			return true;
		};

		const panel = createCommentPanel({
			store, translate, task: form.task, language: familyOf, site,
			notification: options.notification,
			onChange: refresh,
			onApply: () => { void paste.apply(editor, manual); },
			onInsertTemplate(text) {
				const replaces = editor.getValue().trim() !== "" && !isUntouched();
				if (replaces && !window.confirm(translate("sourceComments.insertConfirm"))) return;
				void insertTemplate(text);
			},
		});
		const attach = (): void => {
			if (!placeCodeTool(panel.button, target.codeTools)) submitButton()?.after(panel.button);
		};
		attach();
		let task = form.task();
		form.observe(editor, () => {
			// 問題を移って提出欄が作り直されたら、ボタンを置き直す
			if (!panel.button.isConnected) attach();
			panel.reload();
			// 別の問題のエディタには、前の問題で入れた内容を引き継がない
			if (target.replacesEditor && form.task() !== task) {
				task = form.task();
				blocks.reset();
				autoInserted = null;
				autoInsert();
				return;
			}
			if (autoInsert()) return;
			// 空のコードには何も入れないので、ヘッダーを取りに行かない。取りに行くと、その間の提出を待たせて取り消してしまう
			if (!editor.getValue().trim()) return;
			if (blocks.applied && options.runnerHeader !== "none") {
				void paste.apply(editor, {...manual, transform: (code, ctx) => process(code, ctx, true)});
			} else refresh();
		});
		paste.add(target, lookup, {
			...manual,
			transform: (code, ctx) => isWholeCode(ctx.original, ctx.pasted) ? process(code, ctx, false) : code,
		});
		autoInsert();
	},
});
