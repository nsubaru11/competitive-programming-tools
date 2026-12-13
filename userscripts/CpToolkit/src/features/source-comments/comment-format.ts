import {languageCatalog} from "@catalog/tables";
import type {Translate} from "@catalog/messages";
import {commentSyntaxOf} from "@domain/execution/language";
import type {SnippetBody} from "@domain/source/snippets";

/** ヘッダーとフッターの内容ごとに選ぶ、コメントの書き方。 */
export type CommentFormat = "line" | "block" | "none";

export function commentFormatOf({commentOut, multiline}: Pick<SnippetBody, "commentOut" | "multiline">): CommentFormat {
	if (!commentOut) return "none";
	return multiline ? "block" : "line";
}

export function commentFields(format: CommentFormat): {readonly commentOut: boolean; readonly multiline: boolean} {
	return {commentOut: format !== "none", multiline: format === "block"};
}

/** その言語で選べる形式と、選択欄の表示。言語を限らない内容は family が null で、記号を添えない。 */
export function commentChoices(translate: Translate, family: string | null): ReadonlyArray<{readonly value: CommentFormat; readonly label: string}> {
	const syntax = family === null ? null : commentSyntaxOf(languageCatalog, family);
	const block = syntax?.open !== undefined && syntax.close !== undefined ? `${syntax.open} ${syntax.close}` : null;
	const withSymbols = (label: string, symbols: string | null | undefined): string => {
		return symbols ? translate("sourceComments.formatSymbols").replace("{format}", label).replace("{symbols}", () => symbols) : label;
	};
	return [
		{value: "line", label: withSymbols(translate("sourceComments.formatLine"), syntax?.line ?? block)},
		// まとめて囲む記号が無い言語では選べない
		...syntax && block === null ? [] : [{value: "block" as const, label: withSymbols(translate("sourceComments.formatBlock"), block)}],
		{value: "none", label: translate("sourceComments.formatNone")},
	];
}
