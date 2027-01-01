import {includesSubmissionHeader, normalizeNewlines} from "@cp-tools/shared";
import type {Translate} from "@catalog/messages";
import type {JudgeLanguage} from "@domain/execution/result";
import {type CommentSyntax, headerOffset, insertHeader} from "@domain/source/comment";
import type {LocalRunnerClient} from "@application/execution/local-runner";
import {isUnreachable, LocalRunnerError, localRunnerErrorText} from "@application/execution/local-runner-error";

/** Local Runner のヘッダーと後ろの空行。起動していないか、付けるヘッダーが無ければ空。name が空なら言語のヘッダーを使う。 */
export async function loadRunnerHeader(localRunner: LocalRunnerClient, language: JudgeLanguage | null, name = ""): Promise<string> {
	if (!language?.family || !localRunner.isAvailable()) return "";
	try {
		const compiler = await localRunner.compilerFor(language);
		if (!compiler) return "";
		const header = (await localRunner.header(compiler, name.trim() || true))?.trimEnd();
		return header ? `${normalizeNewlines(header)}\n\n` : "";
	} catch (error) {
		if (isUnreachable(error)) return "";
		throw error;
	}
}

/** ヘッダーを読めなかったことを知らせる通知の題名と説明。知らせなくてよい失敗なら null。 */
export function runnerHeaderFailure(error: unknown, translate: Translate): {readonly title: string; readonly detail: string} | null {
	if (!(error instanceof LocalRunnerError) || !error.notify) return null;
	return {title: translate("sourceComments.runnerHeaderFailed"), detail: localRunnerErrorText(error, translate)};
}

/** 本文の先頭にヘッダーを置く。同じヘッダーで始まっていれば足さない。 */
export function withRunnerHeader(code: string, block: string, syntax: CommentSyntax): string {
	const body = normalizeNewlines(code);
	if (includesSubmissionHeader(body, block.trimEnd(), headerOffset(body, syntax))) return code;
	return insertHeader(body, block, syntax);
}
