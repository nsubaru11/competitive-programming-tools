import {AppError, isIdentifier, isJavaQualifiedName} from "@cp-tools/shared";
import type {Translate} from "@catalog/messages";
import {languageCatalog} from "@catalog/tables";
import {commentSyntaxOf} from "@domain/execution/language";
import {SUBMISSION_ROUTES, usesSnippets} from "@domain/page/route";
import {option, sharedAcrossSites} from "@domain/settings/option";
import {featureToastPlaceOption} from "@domain/settings/toast-place";
import {isWholeCode} from "@domain/source/comment";
import {LocalRunnerError, localRunnerErrorText} from "@application/execution/local-runner-error";
import {defineFeature} from "@application/feature/definition";
import {type CodeEditor, EDITOR_SETUP_DELAY_MS} from "@application/ports/code-editor";
import {loadRunnerHeader, withRunnerHeader} from "@application/source/runner-header";
import {
	type FallbackOptions,
	languageSupport,
	type SubmissionLanguage,
	type SubmissionTransformResult,
	transformSubmission,
} from "@application/source/submission-transform";
import {showActionWarning, type Toast} from "@ui/toast/toast";

const FOLD_DELAY_MS = 100;
const PASTE_ORDER = 10;
const LOCAL_RUNNER_GUIDE_URL = "https://github.com/nsubaru11/competitive-programming-tools/tree/main/local-runner";

/** 変換の結果、提出するとコンパイルエラーになると分かっていれば知らせる。 */
function notifyTransformProblem(
	code: string,
	{family}: SubmissionLanguage,
	{failure, via}: SubmissionTransformResult,
	options: FallbackOptions,
	translate: Translate,
	place: Toast["place"],
): void {
	const support = languageSupport(family);
	if (failure) {
		const {error} = failure;
		if (error instanceof LocalRunnerError && !error.notify) return;
		const imports = support.unresolvedImports?.(failure.diagnosticSource ?? code, failure.items) ?? [];
		const reason = error instanceof LocalRunnerError ? localRunnerErrorText(error, translate) : failure.items.find(item => item.kind === "ERROR")?.message;
		showActionWarning({
			place,
			title: translate(via === "fallback" ? "submissionHelper.fallbackFailed" : imports.length > 0 ? "submissionHelper.unresolvedImports" : "submissionHelper.transformFailed"),
			detail: imports.length > 0 ? imports.join("\n") : reason ?? failure.diagnostics.split("\n", 1)[0] ?? "",
			...(failure.diagnostics && {more: {label: translate("submissionHelper.diagnostics"), text: failure.diagnostics}}),
		});
	} else if (via !== "localRunner" && support.needsLocalRunner?.(code, options)) {
		// ライブラリの展開は Local Runner の Java Compiler API が行う。ブラウザの字句の置換ではできない
		showActionWarning({
			place,
			title: translate("submissionHelper.localRunnerRequired").replace("{package}", options.libraryPackage),
			detail: translate("submissionHelper.localRunnerGuide"),
			href: LOCAL_RUNNER_GUIDE_URL,
		});
	}
}

export const submissionHelper = defineFeature({
	id: "submission-helper",
	title: "submissionHelper.title",
	description: "submissionHelper.description",
	category: "category.execution",
	defaultEnabled: false,
	routes: SUBMISSION_ROUTES,
	phase: "ready",
	options: {
		foldOnPaste: option.boolean(false, "submissionHelper.foldOnPaste"),
		debugFlag: sharedAcrossSites(option.text("", "submissionHelper.debugFlag", {
			validate: value => value === "" || isIdentifier(value),
			invalidMessage: "submissionHelper.debugFlagInvalid",
			placeholder: "DEBUG",
		})),
		renameMain: sharedAcrossSites(option.boolean(true, "submissionHelper.renameMain")),
		libraryPackage: sharedAcrossSites(option.text("", "submissionHelper.libraryPackage", {
			validate: value => value === "" || isJavaQualifiedName(value),
			invalidMessage: "submissionHelper.libraryPackageInvalid",
			placeholder: "mylib",
		})),
		notification: featureToastPlaceOption,
	},
	async start(services) {
		const {options, judge, editors, localRunner, paste, translate, submissionForm} = services;
		const target = judge?.submission;
		if (!judge || !target) return;

		const form = await submissionForm(target);
		form.holdSubmitWhile(paste, () => showActionWarning({place: options.notification, title: translate("submissionHelper.submitChanged"), detail: translate("submissionHelper.submitAgain")}));
		const languageOf = (editor: CodeEditor): SubmissionLanguage | null => {
			const language = form.language(editor);
			return language?.family ? {...language, family: language.family} : null;
		};
		const lookup = {delayMs: EDITOR_SETUP_DELAY_MS};
		void editors.locate(target, lookup).then(editor => {
			if (editor) form.observe(editor);
		});
		paste.add(target, lookup, {
			order: PASTE_ORDER,
			contextKey: form.contextKey,
			async transform(code, {editor, pasted, original, isCurrent}) {
				// 編集中のコードへ一部を貼り付けたときは、全体を書き換えない
				if (!isWholeCode(original, pasted)) return code;
				const language = languageOf(editor);
				if (!language) return code;
				const result = await transformSubmission(code, language, localRunner, options);
				if (!isCurrent()) return code;
				notifyTransformProblem(code, language, result, options, translate, options.notification);
				if (result.failure) throw result.failure.error ?? new AppError("input", result.failure.diagnostics);
				// ヘッダー・フッターの機能が無いサイトでは、Local Runner のヘッダーをここで付ける
				if (usesSnippets(judge)) return result.sourceCode;
				let header: string;
				try {
					header = await loadRunnerHeader(localRunner, language);
				} catch (error) {
					if (error instanceof LocalRunnerError && error.notify && isCurrent()) showActionWarning({
						place: options.notification, title: translate("sourceComments.runnerHeaderFailed"), detail: localRunnerErrorText(error, translate),
					});
					throw error;
				}
				return isCurrent() ? withRunnerHeader(result.sourceCode, header, commentSyntaxOf(languageCatalog, language.family) ?? {}) : code;
			},
			applied(editor) {
				if (!options.foldOnPaste) return;
				const key = form.contextKey(editor);
				const code = editor.getValue();
				setTimeout(() => {
					if (key === form.contextKey(editor) && editor.getValue() === code) editor.foldTopLevel();
				}, FOLD_DELAY_MS);
			},
		});
	},
});
