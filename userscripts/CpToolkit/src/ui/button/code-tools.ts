/** 整形や復元のボタンを置く場所。before なら、その要素の前に行を足して置く。 */
export type CodeToolPlace = {readonly selector: string; readonly before?: boolean};

/** 指定の無いサイトでは、エディタのボタン列に置く。 */
const DEFAULT_PLACE: CodeToolPlace = {selector: ".editor-buttons"};

const ROW_ATTRIBUTE = "data-cp-code-tools";

export function codeToolAnchor(place: CodeToolPlace = DEFAULT_PLACE): Element | null {
	return document.querySelector(place.selector);
}

/**
 * 整形や復元など、コードを扱うボタンを、エディタの側に置く。テストや提出のボタンとは場所を分ける。
 * 置き場所が見つからなければ false。
 */
export function placeCodeTool(button: Element, place: CodeToolPlace = DEFAULT_PLACE): boolean {
	const anchor = codeToolAnchor(place);
	if (!anchor) return false;
	if (place.before) rowBefore(anchor).append(button);
	else if (anchor.matches("button, input, a, select, textarea, label")) anchor.after(button);
	else anchor.append(button);
	return true;
}

/** エディタの中には足せないので、前に行を作る。ボタンを置く機能どうしで、同じ行を使う。 */
function rowBefore(anchor: Element): Element {
	const previous = anchor.previousElementSibling;
	if (previous?.hasAttribute(ROW_ATTRIBUTE)) return previous;
	const row = document.createElement("div");
	row.setAttribute(ROW_ATTRIBUTE, "");
	anchor.before(row);
	return row;
}
