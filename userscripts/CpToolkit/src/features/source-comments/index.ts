import {normalizeNewlines} from "@cp-tools/shared";
import {languageCatalog} from "@catalog/tables";
import {commentSyntaxOf} from "@domain/execution/language";
import {SUBMISSION_ROUTES, usesSnippets} from "@domain/page/route";
import {option, sharedAcrossSites} from "@domain/settings/option";
import {featureToastPlaceOption} from "@domain/settings/toast-place";
import {type CommentStyle, fillVariables, isWholeCode, toComment} from "@domain/source/comment";
import {type AffixKind, effectiveAffix, isAutoInsert, selectedSnippet, type Snippets} from "@domain/source/snippets";
import {LocalRunnerError, localRunnerErrorText} from "@application/execution/local-runner-error";
import {defineFeature} from "@application/feature/definition";
import {EDITOR_SETUP_DELAY_MS} from "@application/ports/code-editor";
import type {PasteContext, PasteStep} from "@application/source/paste-pipeline";
import {loadRunnerHeader} from "@application/source/runner-header";
import {SnippetStore} from "@application/source/snippet-store";
import {codeToolAnchor, placeCodeTool} from "@ui/button/code-tools";
import {showActionWarning} from "@ui/toast/toast";
import {createBlockComposer, type Slot} from "./blocks";
import {createCommentPanel} from "./panel";
import {problemVariables, snippetSites} from "./variables";

export const sourceComments = defineFeature({
	id: "source-comments",
	title: "sourceComments.title",
	description: "sourceComments.description",
	category: "category.submission",
	defaultEnabled: true,
	routes: SUBMISSION_ROUTES.filter(route => snippetSites.some(({id}) => route.startsWith(`${id}:`))),
	phase: "ready",
	options: {
		runnerHeader: option.select("above", "sourceComments.runnerHeader", [
			{value: "above", label: "sourceComments.runnerHeaderAbove"},
			{value: "below", label: "sourceComments.runnerHeaderBelow"},
			{value: "none", label: "sourceComments.runnerHeaderNone"},
		]),
		// Local Runner の setheader と同じ規則の名前だけを受け付ける。空なら言語のヘッダーを使う
		runnerHeaderName: sharedAcrossSites(option.text("", "sourceComments.runnerHeaderName", {
			validate: value => value === "" || /^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(value),
			invalidMessage: "sourceComments.runnerHeaderNameInvalid",
		})),
		notification: featureToastPlaceOption,
	},
	async start(services) {
		const {options, judge, localRunner, editors, paste, state, translate, submissionForm} = services;
		const target = judge?.submission;
		if (!target || !usesSnippets(judge)) return;
		const site = judge.id;
		const form = await submissionForm(target);
		const lookup = {delayMs: EDITOR_SETUP_DELAY_MS};
		const editor = await editors.locate(target, lookup);
		if (!editor || editor.isReadOnly()) return;
		const submitButton = () => form.submitButton() as Element | null;
		if (!target.replacesEditor && !codeToolAnchor(target.codeTools) && !submitButton()) return;
		form.holdSubmitWhile(paste, () => showActionWarning({place: options.notification, title: translate("submissionHelper.submitChanged"), detail: translate("submissionHelper.submitAgain")}));
		const store = new SnippetStore(state);
		let contentRevision = 0;
		/** 自動で挿入した直後のコード。変えていなければ、言語や問題に合わせて入れ直せる。 */
		let autoInserted: string | null = null;

		const familyOf = (): string | null => form.language(editor)?.family ?? editor.commentFamily?.() ?? null;
		/** {url} などを、表示中の問題の情報に置き換える。 */
		const fill = (text: string): string => fillVariables(text, problemVariables(judge, form.task(), form.title()));

		const order: Slot[] = options.runnerHeader === "above" ? ["runner", "header", "footer"] : ["header", "runner", "footer"];
		const blocks = createBlockComposer({order, onUnsupported: unsupported => panel.setUnsupported(unsupported)});

		/** 一度の反映では、ヘッダーとフッターで登録内容・言語・問題の情報を共有する。 */
		const compose = (code: string, runner: string, refresh: boolean, snippets: Snippets) => {
			const family = familyOf();
			const syntax = family ? commentSyntaxOf(languageCatalog, family) : null;
			const url = form.task();
			let variables: ReturnType<typeof problemVariables> | undefined;
			const render = (slot: AffixKind) => {
				const body = effectiveAffix(snippets, slot, url, family, site);
				if (!body) return {block: "", variants: []};
				const text = body.text.trimEnd();
				const filled = text.includes("{") ? fillVariables(text, variables ??= problemVariables(judge, url, form.title())) : text;
				if (!filled) return {block: "", variants: []};
				const commented = (style: CommentStyle): string | null => {
					const comment = syntax && toComment(filled, syntax, style);
					return comment === null ? null : `${comment}\n`;
				};
				const style = body.multiline ? "block" : "line";
				const block = body.commentOut ? commented(style) : `${filled}\n`;
				// 再適用のときだけ、前の形式のコメントも重複判定に使う。
				const variants: string[] = [];
				if (!refresh && block) {
					for (const other of ["line", "block"] as const) {
						if (body.commentOut && other === style) continue;
						const candidate = commented(other);
						if (candidate && candidate !== block) variants.push(candidate);
					}
				}
				return {block, variants};
			};
			return blocks.compose(code, runner, refresh, {syntax: syntax ?? {}, render});
		};

		const isUntouched = (code: string): boolean => autoInserted !== null && normalizeNewlines(code) === autoInserted;
		const process = async (code: string, context: PasteContext, mode: "apply" | "refresh" | "auto" | "replace", snippets?: Snippets): Promise<string> => {
			let runner = "";
			try {
				if (options.runnerHeader !== "none" && localRunner.isAvailable()) {
					// 通信中に別のタブで編集された可能性がある。
					snippets = undefined;
					runner = await loadRunnerHeader(localRunner, form.language(editor), options.runnerHeaderName);
				}
			} catch (error) {
				if (error instanceof LocalRunnerError && error.notify && context.isCurrent()) showActionWarning({
					place: options.notification, title: translate("sourceComments.runnerHeaderFailed"), detail: localRunnerErrorText(error, translate),
				});
				throw error;
			}
			if (!context.isCurrent()) return code;
			const result = compose(code, runner, mode === "refresh", snippets ?? store.read());
			const trackTemplate = mode === "auto" || (mode !== "replace" && isUntouched(code));
			context.onCommit(() => {
				autoInserted = trackTemplate ? normalizeNewlines(result.code) : null;
				blocks.markApplied();
				result.commit();
			});
			return result.code;
		};
		const key = () => JSON.stringify([form.contextKey(editor), contentRevision]);
		const manual: PasteStep = {order: 20, contextKey: key, transform: (code, ctx) => process(code, ctx, "apply")};
		const refresh = (snippets: Snippets) => {
			contentRevision++;
			const code = editor.getValue();
			const result = compose(code, blocks.runner, true, snippets);
			if (result.code !== code) editor.setValue(result.code);
			// 自動挿入したままの本文なら、設定による書き換え後も言語に合わせて入れ直せる。
			autoInserted = isUntouched(code) ? normalizeNewlines(result.code) : null;
			result.commit();
		};

		/** エディタをテンプレートに置き換え、貼り付けと同じようにヘッダーとフッターを付ける。 */
		const insertTemplate = (text: string, mode: "replace" | "auto", snippets?: Snippets): Promise<boolean> => paste.apply(editor, {
			...manual,
			transform: (_code, ctx) => process(fill(text.endsWith("\n") ? text : `${text}\n`), ctx, mode, snippets),
		});

		/** 空か、自動で挿入したままのエディタに、今の言語のテンプレートを入れる。入れなければ false。 */
		const autoInsert = (snippets: Snippets): boolean => {
			if (!isAutoInsert(snippets, site)) return false;
			const code = editor.getValue();
			if (code.trim() && !isUntouched(code)) return false;
			const family = familyOf();
			const template = family === null ? null : selectedSnippet(snippets, "template", family, site);
			if (!template?.text.trim()) return false;
			void insertTemplate(template.text, "auto", snippets);
			return true;
		};

		const panel = createCommentPanel({
			store, translate, task: form.task, language: familyOf, site,
			notification: options.notification,
			onChange: refresh,
			onApply: () => { void paste.apply(editor, manual); },
			onInsertTemplate(text) {
				const code = editor.getValue();
				const replaces = code.trim() !== "" && !isUntouched(code);
				if (replaces && !window.confirm(translate("sourceComments.insertConfirm"))) return;
				void insertTemplate(text, "replace");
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
			const snippets = store.read();
			panel.reload(snippets);
			// 別の問題のエディタには、前の問題で入れた内容を引き継がない
			if (target.replacesEditor && form.task() !== task) {
				task = form.task();
				blocks.reset();
				autoInserted = null;
				autoInsert(snippets);
				return;
			}
			if (autoInsert(snippets)) return;
			// 空のコードには何も入れないので、ヘッダーを取りに行かない。取りに行くと、その間の提出を待たせて取り消してしまう
			if (!editor.getValue().trim()) return;
			if (blocks.applied && options.runnerHeader !== "none") {
				void paste.apply(editor, {...manual, transform: (code, ctx) => process(code, ctx, "refresh", snippets)});
			} else refresh(snippets);
		});
		paste.add(target, lookup, {
			...manual,
			transform: (code, ctx) => isWholeCode(ctx.original, ctx.pasted) ? process(code, ctx, "replace") : code,
		});
		const initial = store.read();
		panel.reload(initial);
		autoInsert(initial);
	},
});
