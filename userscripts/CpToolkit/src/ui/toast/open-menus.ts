// サイトのドロップダウン(開いている間だけ表示されるメニュー)の位置を調べる。通知が、開いたメニューにかぶらないようにするために使う。

/** Bootstrap 3 のドロップダウン。親に open が付いている間だけ表示される。AtCoder が使う。 */
const OPEN_MENU = ".open > .dropdown-menu";

/** 開いているドロップダウンの範囲。 */
export function openMenuRects(): DOMRect[] {
	return [...document.querySelectorAll(OPEN_MENU)].map((menu) => menu.getBoundingClientRect()).filter(({width, height}) => width > 0 && height > 0);
}

/** 2つの範囲が重なっているか。接しているだけなら重ならない。 */
export function overlaps(a: DOMRect, b: DOMRect): boolean {
	return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

/** ドロップダウンの開閉(class の変化)を見張る。返す関数で見張るのをやめる。 */
export function watchMenus(onChange: () => void): () => void {
	const observer = new MutationObserver(onChange);
	observer.observe(document.body, {attributes: true, attributeFilter: ["class"], subtree: true});
	return () => observer.disconnect();
}
