import css from "./page-button.css" with {type: "text"};

/** ページに置くボタンに付けるクラス。AtCoder では、サイトの見た目のまま。 */
export const PAGE_BUTTON_CLASS = "cp-button";

/** AtCoder 以外のサイトで、ページに置くボタンの見た目を AtCoder にそろえる。 */
export function installPageButtonStyle(): void {
	const style = document.createElement("style");
	style.textContent = css;
	document.head.append(style);
}
