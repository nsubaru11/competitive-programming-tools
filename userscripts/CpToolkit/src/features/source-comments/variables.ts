import {judges} from "@catalog/judges";
import type {MessageKey, Translate} from "@catalog/messages";
import {localDate, problemIds, problemTitle, type VariableName} from "@domain/source/variables";
import {type JudgeDefinition, usesSnippets} from "@domain/page/route";

/** テンプレートなどの変数を定義したサイトだけを管理画面に出す。 */
export const snippetSites = judges.filter(usesSnippets);

/** そのサイトで置き換える変数の値。値が分からないものは空にし、サイトに無い変数は含めない(書いたまま残る)。 */
export function problemVariables(judge: JudgeDefinition, url: string, heading: string): Readonly<Record<string, string>> {
	const ids = () => problemIds(judge.id, new URL(url, location.href).pathname);
	const values: Readonly<Record<VariableName, () => string>> = {
		url: () => url,
		task: () => ids().task,
		contest: () => ids().contest,
		title: () => problemTitle(judge.id, heading),
		date: () => localDate(new Date()),
	};
	return Object.fromEntries((judge.variables ?? []).map((name) => [name, values[name]()]));
}

const LABELS: Readonly<Record<VariableName, MessageKey>> = {
	url: "sourceComments.variableUrl",
	task: "sourceComments.variableTask",
	contest: "sourceComments.variableContest",
	title: "sourceComments.variableTitle",
	date: "sourceComments.variableDate",
};

/** サイトによって意味が違う変数の説明。 */
const SITE_LABELS: Readonly<Record<string, Partial<Record<VariableName, MessageKey>>>> = {
	yukicoder: {task: "sourceComments.variableTaskNumber"},
	aoj: {contest: "sourceComments.variableCourse"},
};

export function describeVariables(translate: Translate, {id, name, variables = []}: JudgeDefinition): string {
	const list = variables.map((variable) => translate(SITE_LABELS[id]?.[variable] ?? LABELS[variable]));
	return translate("sourceComments.variables").replace("{site}", name).replace("{list}", () => list.join(translate("sourceComments.variableSeparator")));
}
