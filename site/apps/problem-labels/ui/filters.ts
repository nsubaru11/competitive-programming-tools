import type {Conditions} from "../domain/conditions";
import {COLORS} from "../domain/difficulty";
import {createChoices} from "./choices";
import {colorMark} from "./difficulty-mark";
import {h} from "./dom";

/** 問題を絞り込む条件のうち、ラベルのほかの欄。 */
export interface Filters {
	readonly element: HTMLElement;
	update(conditions: Conditions): void;
}

const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"];

/** 欄の中身が条件と同じなら、書き換えない。書き換えると、入力の途中の文字やカーソルの位置が変わるため。 */
function setValue(input: HTMLInputElement, value: string): void {
	if (input.value !== value) input.value = value;
}

/** lastRound は、いちばん新しい回の番号。onChange には、変わった条件だけを渡す。 */
export function createFilters(lastRound: number, onChange: (changes: Partial<Conditions>) => void): Filters {
	const text = h("input", {type: "search", class: "text", placeholder: "題名や回で探す（例：Cross、ABC300 F）", "aria-label": "題名や回で探す"});
	text.addEventListener("input", () => onChange({text: text.value}));
	const colors = createChoices("難易度", COLORS.map(({id, name}) => ({value: id, content: [colorMark(id), name]})), selected => onChange({colors: selected}));
	const letters = createChoices("問題", LETTERS.map(letter => ({value: letter, content: [letter === "H" ? "H/Ex" : letter]})), selected => onChange({letters: selected}));
	const roundInput = (label: string, placeholder: number, change: (value: number | null) => void): HTMLInputElement => {
		const input = h("input", {type: "number", min: 1, max: lastRound, inputmode: "numeric", placeholder, "aria-label": label});
		input.addEventListener("input", () => change(input.value === "" ? null : input.valueAsNumber));
		return input;
	};
	const first = roundInput("最初の回", 1, value => onChange({first: value}));
	const last = roundInput("最後の回", lastRound, value => onChange({last: value}));
	return {
		element: h("div", {class: "filters"},
			text,
			colors.element,
			letters.element,
			h("fieldset", {class: "choices rounds"}, h("legend", {}, "回"), h("div", {class: "range"}, "ABC", first, "〜", last))),
		update: conditions => {
			setValue(text, conditions.text);
			colors.update(conditions.colors);
			letters.update(conditions.letters);
			setValue(first, String(conditions.first ?? ""));
			setValue(last, String(conditions.last ?? ""));
		},
	};
}
