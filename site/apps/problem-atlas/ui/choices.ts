import {h} from "./dom";

export type Choice<T extends string> = {
	readonly value: T;
	readonly content: readonly (Node | string)[];
	/** 読み上げる名前。content だけでは意味が分からないときに付ける。 */
	readonly label?: string;
};

/** いくつでも選べる、横並びの選択肢。中身はチェックボックスなので、キーボードでも選べる。 */
export interface Choices<T extends string> {
	readonly element: HTMLFieldSetElement;

	update(selected: readonly T[]): void;
}

export function createChoices<T extends string>(legend: string, choices: readonly Choice<T>[], onChange: (selected: readonly T[]) => void): Choices<T> {
	const items = choices.map(({value, content, label}) => {
		const input = h("input", {type: "checkbox", "aria-label": label ?? null});
		input.addEventListener("change", () => onChange(items.filter(item => item.input.checked).map(item => item.value)));
		return {value, input, element: h("label", {}, input, ...content)};
	});
	return {
		element: h("fieldset", {class: "choices"}, h("legend", {}, legend), h("div", {class: "row"}, ...items.map(({element}) => element))),
		update: selected => {
			for (const {value, input} of items) input.checked = selected.includes(value);
		},
	};
}
