import css from "./page-button.css" with {type: "text"};

/** ページに置くボタンに付けるクラス。Bootstrap のあるサイトでは、サイトの見た目のまま。 */
export const PAGE_BUTTON_CLASS = "cp-button";

/** Bootstrap の無いサイトで、ページに置くボタンの見た目を足す。 */
export function installPageButtonStyle(): void {
	const style = document.createElement("style");
	style.textContent = css;
	document.head.append(style);
}
