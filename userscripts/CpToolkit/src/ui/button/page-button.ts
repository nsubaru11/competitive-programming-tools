import placesCss from "./page-button-places.css" with {type: "text"};
import css from "./page-button.css" with {type: "text"};

/** ページに置くボタンに付けるクラス。 */
export const PAGE_BUTTON_CLASS = "cp-button";

/** ページに置くボタンの見た目を、どのサイトでもそろえる。 */
export function installPageButtonStyle(): void {
	const style = document.createElement("style");
	style.textContent = `${css}\n${placesCss}`;
	document.head.append(style);
}
