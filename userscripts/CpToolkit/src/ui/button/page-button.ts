import placesCss from "./page-button-places.css" with {type: "text"};
import css from "./page-button.css" with {type: "text"};

/** ページに置くボタンに付けるクラス。 */
export const PAGE_BUTTON_CLASS = "cp-button";

const COPIED_MARK_MS = 1500;

/** コピーした直後は、記号だけをチェックにする。文字を変えると幅が広がり、隣のボタンがずれる。 */
export function showCopied(button: Element): void {
	button.classList.add("cp-copied");
	setTimeout(() => button.classList.remove("cp-copied"), COPIED_MARK_MS);
}

/** ページに置くボタンの見た目を、どのサイトでもそろえる。 */
export function installPageButtonStyle(): void {
	const style = document.createElement("style");
	style.textContent = `${css}\n${placesCss}`;
	document.head.append(style);
}
