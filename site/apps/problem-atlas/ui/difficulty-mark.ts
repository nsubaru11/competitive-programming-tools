import {colorOf, heightInColor, type ColorId} from "../domain/difficulty";
import {h} from "./dom";

/** 難易度の色の丸。色は、style.css で決める。 */
export function colorMark(color: ColorId): HTMLElement {
	return h("span", {class: "color-mark", "data-color": color});
}

/** 難易度を表す丸。色の中で高いほど、多く塗る。 */
export function difficultyMark(difficulty: number): HTMLElement {
	const {id, name} = colorOf(difficulty);
	const mark = colorMark(id);
	const label = `難易度 ${difficulty}（${name}）`;
	mark.role = "img";
	mark.ariaLabel = label;
	mark.title = label;
	mark.style.setProperty("--fill", `${Math.round(heightInColor(difficulty) * 100)}%`);
	return mark;
}
