type Attributes = Readonly<Record<string, string | number | boolean | null>>;
type Child = Node | string | null;

const SVG = "http://www.w3.org/2000/svg";

/** 属性を付ける。true は値の無い属性にし、false と null は属性を外す。 */
export function setAttributes(element: Element, attributes: Attributes): void {
	for (const [name, value] of Object.entries(attributes)) {
		if (value === false || value === null) element.removeAttribute(name);
		else element.setAttribute(name, value === true ? "" : String(value));
	}
}

function build<E extends Element>(element: E, attributes: Attributes, children: readonly Child[]): E {
	setAttributes(element, attributes);
	element.append(...children.filter(child => child !== null));
	return element;
}

/** HTML の要素を作る。文字列の子は、文字のまま入る。 */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attributes: Attributes = {}, ...children: readonly Child[]): HTMLElementTagNameMap[K] {
	return build(document.createElement(tag), attributes, children);
}

/** SVG の要素を作る。 */
export function svg<K extends keyof SVGElementTagNameMap>(tag: K, attributes: Attributes = {}, ...children: readonly Child[]): SVGElementTagNameMap[K] {
	return build(document.createElementNS(SVG, tag), attributes, children);
}

/** 子の要素を入れ替える。そのままの場所に残る要素は動かさないので、フォーカスとスクロールの位置が保たれる。 */
export function setChildren(parent: Element, children: readonly Element[]): void {
	for (const child of [...parent.children]) if (!children.includes(child)) child.remove();
	children.forEach((child, i) => {
		const current = parent.children[i];
		if (current !== child) parent.insertBefore(child, current ?? null);
	});
}
