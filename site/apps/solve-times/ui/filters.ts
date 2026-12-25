import {taskLevelOf} from "@cp-tools/shared";
import {KINDS, type Kind} from "../domain/contest";
import type {Filter, Measure} from "../domain/series";
import {createChoices} from "./choices";
import {h} from "./dom";
import {letterName, MEASURE_NAMES} from "./format";
import {createRecent} from "./recent";

/** 表示する条件。letter は表示する問題で、null はすべて。 */
export type Conditions = Filter & {readonly measure: Measure; readonly letter: string | null};

export interface Filters {
	readonly element: HTMLElement;

	/** 条件に合わせて、選んだ状態を変える。letters は、選べる問題の記号。 */
	update(conditions: Conditions, letters: readonly string[]): void;
}

/** 絞り込みの欄を作る。onChange には、変わった条件だけを渡す。 */
export function createFilters(onChange: (changes: Partial<Conditions>) => void): Filters {
	const kinds = createChoices<Kind>("種類", kind => onChange({kind}));
	const measures = createChoices<Measure>("時間", measure => onChange({measure}));
	const recents = createRecent(recent => onChange({recent}));
	const problems = createChoices<string | null>("問題", letter => onChange({letter}));
	const rated = h("input", {type: "checkbox"});
	rated.addEventListener("change", () => onChange({ratedOnly: rated.checked}));
	kinds.element.classList.add("kinds");
	return {
		element: h("div", {class: "filters"}, kinds.element, h("label", {class: "check"}, rated, "Rated の回だけ"), measures.element, recents.element, problems.element),
		update: ({kind, ratedOnly, measure, recent, letter}, letters) => {
			kinds.update(KINDS.map(value => ({value, name: value, level: null})), kind);
			// AWC にはレートが付かないので、選べないようにする
			rated.disabled = kind === "AWC";
			rated.checked = ratedOnly && !rated.disabled;
			measures.update((["lap", "elapsed"] as const).map(value => ({value, name: MEASURE_NAMES[value], level: null})), measure);
			recents.update(recent);
			problems.update([
				{value: null, name: "すべて", level: null},
				...letters.map(value => ({value, name: letterName(kind, value), level: taskLevelOf(kind, value)})),
			], letter);
		},
	};
}
