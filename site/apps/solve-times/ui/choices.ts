import type {TaskLevel} from "@cp-tools/shared";
import {h, setAttributes, setChildren} from "./dom";

export type Choice<T> = {
	readonly value: T;
	readonly name: string;
	/** 選択肢に付ける色。 */
	readonly level: TaskLevel | null;
};

/** 1つだけ選ぶ、横並びの選択肢。中身はラジオボタンなので、キーボードでも選べる。 */
export interface Choices<T> {
	readonly element: HTMLFieldSetElement;

	/** 選択肢をそろえ、current を選んだ状態にする。 */
	update(choices: readonly Choice<T>[], current: T): void;
}

/** legend は見出しで、ページの中で重ならない名前にする。others は、選択肢の後ろに置く要素。 */
export function createChoices<T>(legend: string, onChange: (value: T) => void, ...others: readonly HTMLElement[]): Choices<T> {
	const row = h("div", {class: "row"});
	const items = new Map<T, {readonly label: HTMLLabelElement; readonly input: HTMLInputElement; readonly text: HTMLSpanElement}>();
	const itemOf = (value: T) => {
		const known = items.get(value);
		if (known) return known;
		const input = h("input", {type: "radio", name: `choice-${legend}`});
		const text = h("span");
		const item = {label: h("label", {}, input, text), input, text};
		input.addEventListener("change", () => onChange(value));
		items.set(value, item);
		return item;
	};
	return {
		element: h("fieldset", {class: "choices"}, h("legend", {}, legend), row),
		update: (choices, current) => {
			const labels = choices.map(({value, name, level}) => {
				const {label, input, text} = itemOf(value);
				setAttributes(label, {"data-level": level});
				text.textContent = name;
				input.checked = value === current;
				return label;
			});
			setChildren(row, [...labels, ...others]);
		},
	};
}
