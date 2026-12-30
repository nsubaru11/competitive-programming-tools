type Attributes = Readonly<Record<string, string | number | boolean | null>>;

/** HTML の要素を作る。true は値の無い属性にし、false と null の属性は付けない。文字列の子は、文字のまま入る。 */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attributes: Attributes = {}, ...children: readonly (Node | string | null)[]): HTMLElementTagNameMap[K] {
	const element = document.createElement(tag);
	for (const [name, value] of Object.entries(attributes)) if (value !== false && value !== null) element.setAttribute(name, value === true ? "" : String(value));
	element.append(...children.filter(child => child !== null));
	return element;
}

/** ほかのサイトを、新しいタブで開くリンク。target は、読み上げに添える対象。 */
export function siteLink(href: string, label: string, target: string | null = null): HTMLAnchorElement {
	return h("a", {href, target: "_blank", rel: "noopener"}, label, target === null ? null : forReader(target));
}

/** change で画面を変えたために操作中の要素が消えたら、target から操作を続けられるようにする。 */
export function keepFocus(target: HTMLElement, change: () => void): void {
	const isLost = (): boolean => !document.activeElement || document.activeElement === document.body || document.activeElement.closest("[hidden]") !== null;
	const hadFocus = !isLost();
	change();
	if (hadFocus && isLost()) target.focus({preventScroll: true});
}

/** 確定した後に、スマートフォンの画面のキーボードを閉じ、結果が見えるようにする。PC では、続けて打ち直せるように残す。 */
export function closeScreenKeyboard(input: HTMLInputElement): void {
	if (matchMedia("(pointer: coarse)").matches) input.blur();
}

/** 名前に、画面には出さずに添える対象。同じ名前のリンクやボタンを、読み上げで区別できるようにする。 */
export function forReader(target: string): HTMLElement {
	return h("span", {class: "for-reader"}, `（${target}）`);
}
