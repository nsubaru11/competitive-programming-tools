import {colorOf, heightInColor, type ColorId} from "../domain/difficulty";
import {h} from "./dom";

/** 難易度の色の丸。色は、style.css で決める。 */
export function colorMark(color: ColorId): HTMLElement {
	return h("span", {class: "color-mark", "data-color": color});
}

/** 難易度を表す丸と数値。丸は、色の中で高いほど多く塗る。 */
export function difficultyLabel(difficulty: number): HTMLElement {
	const {id, name} = colorOf(difficulty);
	const mark = colorMark(id);
	const label = `難易度 ${difficulty}（${name}）`;
	mark.role = "img";
	mark.ariaLabel = label;
	mark.title = label;
	mark.style.setProperty("--fill", `${Math.round(heightInColor(difficulty) * 100)}%`);
	// 数値は丸の名前に入っているので、二重に読み上げない
	return h("span", {class: "difficulty"}, mark, h("span", {"aria-hidden": "true"}, String(difficulty)));
}
