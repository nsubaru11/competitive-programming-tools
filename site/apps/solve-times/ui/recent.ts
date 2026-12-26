import {createChoices, type Choice} from "./choices";
import {h} from "./dom";

const PRESETS = [20, 50, 100];
const CHOICES: readonly Choice<number | null>[] = [
	{value: null, name: "すべて", level: null},
	...PRESETS.map(value => ({value, name: `${value}回`, level: null})),
];

export interface RecentControl {
	readonly element: HTMLElement;

	update(recent: number | null): void;
}

/** 直近の何回に絞るかを選ぶ。決まった回数のほかに、好きな回数も入れられる。 */
export function createRecent(onChange: (recent: number | null) => void): RecentControl {
	const input = h("input", {type: "number", min: 1, max: 9999, inputmode: "numeric", placeholder: "任意", "aria-label": "直近の回数を指定"});
	const custom = h("label", {class: "custom"}, input, h("span", {}, "回"));
	const choices = createChoices<number | null>("直近", onChange, custom);
	input.addEventListener("change", () => {
		const count = Math.floor(Number(input.value));
		onChange(count >= 1 ? count : null);
	});
	return {
		element: choices.element,
		update: recent => {
			const isCustom = recent !== null && !PRESETS.includes(recent);
			choices.update(CHOICES, recent);
			custom.classList.toggle("active", isCustom);
			// 記録を読む間にも呼ばれるので、入力中の数は消さない
			if (!isCustom && document.activeElement !== input) input.value = "";
		},
	};
}
