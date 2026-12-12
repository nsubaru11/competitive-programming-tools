/** ほかの入出力例のボタンより後ろに並べるボタンの印。 */
const LAST_ATTRIBUTE = "data-cp-sample-button-last";

/**
 * 入出力例の見出しの行にボタンを置く。見出しの下に行を足すと、ページが縦に長くなる。
 * 置く順は読み込みで変わるので、last のボタンは常に後ろに並べる。
 */
export function placeSampleButton(heading: Element, button: HTMLElement, {last = false} = {}): void {
	// 見出しの文字と、ボタンどうしの高さをそろえる
	button.style.verticalAlign = "middle";
	const end = heading.querySelector(`:scope > [${LAST_ATTRIBUTE}]`);
	if (last) button.setAttribute(LAST_ATTRIBUTE, "");
	if (!last && end) end.before(button);
	else heading.append(button);
}
