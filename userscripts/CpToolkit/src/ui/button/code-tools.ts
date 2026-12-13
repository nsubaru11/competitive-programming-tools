/** 整形や復元のボタンを置く場所。before なら、その要素の前に行を足して置く。divided なら、サイトのボタンと区切った枠に置く。 */
export type CodeToolPlace = {readonly selector: string; readonly before?: boolean; readonly divided?: boolean};

/** 指定の無いサイトでは、エディタのボタン列に置く。 */
const DEFAULT_PLACE: CodeToolPlace = {selector: ".editor-buttons"};

const ROW_ATTRIBUTE = "data-cp-code-tools";
const GROUP_ATTRIBUTE = "data-cp-code-group";
/** ほかのコード用ボタンより後ろに並べるボタンの印。 */
const LAST_ATTRIBUTE = "data-cp-code-tool-last";

export function codeToolAnchor(place: CodeToolPlace = DEFAULT_PLACE): Element | null {
	return document.querySelector(place.selector);
}

/**
 * 整形や復元など、コードを扱うボタンを、エディタの側に置く。テストや提出のボタンとは場所を分ける。
 * 置き場所が見つからなければ false。置く順は読み込みで変わるので、last のボタンは常に後ろに並べる。
 */
export function placeCodeTool(button: Element, place: CodeToolPlace = DEFAULT_PLACE, {last = false} = {}): boolean {
	const anchor = codeToolAnchor(place);
	if (!anchor) return false;
	const beside = !place.before && anchor.matches("button, input, a, select, textarea, label");
	const container = place.before ? rowBefore(anchor) : beside ? anchor.parentElement : place.divided ? groupIn(anchor) : anchor;
	if (!container) return false;
	const end = container.querySelector(`:scope > [${LAST_ATTRIBUTE}]`);
	if (last) {
		button.setAttribute(LAST_ATTRIBUTE, "");
		container.append(button);
	} else if (beside) anchor.after(button);
	else if (end) end.before(button);
	else container.append(button);
	return true;
}

/** サイトのボタンと同じ欄では、足したボタンだと分かるように、区切り線を引く枠にまとめる。 */
function groupIn(anchor: Element): Element {
	const existing = anchor.querySelector(`:scope > [${GROUP_ATTRIBUTE}]`);
	if (existing) return existing;
	const group = document.createElement("div");
	group.setAttribute(GROUP_ATTRIBUTE, "");
	anchor.append(group);
	return group;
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
