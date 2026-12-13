import {normalizeNewlines} from "@atcoder-tools/shared";
import {languageCatalog} from "@catalog/tables";
import {commentSyntaxOf} from "@domain/execution/language";
import {contestIdOf, SUBMISSION_ROUTES} from "@domain/page/route";
import {option, sharedAcrossSites, shownWhen} from "@domain/settings/option";
import {featureToastPlaceOption} from "@domain/settings/toast-place";
import {fillVariables, isWholeCode, toComment} from "@domain/source/comment";
import {type AffixKind, effectiveAffix, selectedSnippet} from "@domain/source/snippets";
import {LocalRunnerError} from "@application/execution/local-runner";
import {defineFeature} from "@application/feature/definition";
import {EDITOR_SETUP_DELAY_MS} from "@application/ports/code-editor";
import type {PasteContext, PasteStep} from "@application/source/paste-pipeline";
import {SnippetStore} from "@application/source/snippet-store";
import {showActionWarning} from "@ui/toast/toast";
import {codeToolAnchor, placeCodeTool} from "@ui/button/code-tools";
import {createBlockComposer, type Slot} from "./blocks";
import {createCommentPanel} from "./panel";

export const sourceComments = defineFeature({
	id: "source-comments",
	title: "sourceComments.title",
	description: "sourceComments.description",
	category: "category.submission",
	defaultEnabled: true,
	routes: SUBMISSION_ROUTES,
	phase: "ready",
	options: {
		templates: option.boolean(true, "sourceComments.templates"),
		autoInsert: shownWhen(option.boolean(false, "sourceComments.autoInsert"), "templates", true),
		style: option.select("line", "sourceComments.style", [
			{value: "line", label: "sourceComments.styleLine"},
			{value: "block", label: "sourceComments.styleBlock"},
		]),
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
		const form = await submissionForm(target);
		const lookup = {delayMs: EDITOR_SETUP_DELAY_MS};
		const editor = await editors.locate(target, lookup);
		if (!editor || editor.isReadOnly()) return;
		const submitButton = () => form.submitButton() as Element | null;
		if (!target.replacesEditor && !codeToolAnchor(target.codeTools) && !submitButton()) return;
		form.holdSubmitWhile(paste, () => showActionWarning({place: options.notification, title: translate("submissionHelper.submitChanged"), detail: ""}));
		const store = new SnippetStore(state);
		const defaultMultiline = options.style === "block";
		let contentRevision = 0;
		/** 自動で挿入した直後のコード。変えていなければ、言語や問題に合わせて入れ直せる。 */
		let autoInserted: string | null = null;

		const familyOf = (): string | null => form.language(editor)?.family ?? editor.commentFamily?.() ?? null;
		const syntaxOf = () => {
			const family = familyOf();
			return family ? commentSyntaxOf(languageCatalog, family) : null;
		};

		/** {url} などを、表示中の問題の情報に置き換える。 */
		const fill = (text: string): string => {
			const url = form.task();
			const page = new URL(url, location.href);
			const task = (page.hash.slice(1) || page.pathname).split("/").filter(Boolean).at(-1) ?? "";
			const contest = contestIdOf(page.pathname) ?? (judge?.id === "codeforces"
				? /\/(?:contest|gym|problemset\/problem)\/(\d+)(?:\/|$)/.exec(page.pathname)?.[1] : undefined);
			return fillVariables(text, {url, task, contest: contest ?? ""});
		};

		const render = (slot: AffixKind): string | null => {
			const body = effectiveAffix(store.read(), slot, form.task(), familyOf());
			const filled = body ? fill(body.text.trimEnd()) : "";
			if (!body || !filled) return "";
			if (!body.commentOut) return `${filled}\n`;
			const syntax = syntaxOf();
			const comment = syntax && toComment(filled, syntax, (body.multiline ?? defaultMultiline) ? "block" : "line");
			return comment === null ? null : `${comment}\n`;
		};

		const order: Slot[] = options.runnerHeader === "above" ? ["runner", "header", "footer"] : ["header", "runner", "footer"];
		const blocks = createBlockComposer({order, render, syntaxOf, onUnsupported: (unsupported) => panel.setUnsupported(unsupported)});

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
			if (!options.templates || !options.autoInsert || (editor.getValue().trim() && !isUntouched())) return false;
			const family = familyOf();
			const template = family === null ? null : selectedSnippet(store.read(), "template", family);
			if (!template?.text.trim()) return false;
			void insertTemplate(template.text).then((inserted) => {
				if (inserted) autoInserted = normalizeNewlines(editor.getValue());
			});
			return true;
		};

		const panel = createCommentPanel({
			store, translate, task: form.task, language: familyOf, templates: options.templates, defaultMultiline,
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
