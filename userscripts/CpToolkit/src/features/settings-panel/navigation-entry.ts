import {h, injectStyle} from "@ui/element";
import css from "./navigation-entry.css" with {type: "text"};

/** サイトのメニューに設定画面へのリンクを追加する。メニューが見つからないページでは何もしない。 */
export function addNavigationEntry(listSelectors: readonly string[], label: string, onOpen: () => void): void {
	const list = listSelectors.map((selector) => document.querySelector(selector)).find((element) => element !== null);
	if (!list) return;
	injectStyle(css);
	const link = h("a", {href: "#"}, h("span", {className: "cp-settings-entry"}, gearIcon(), label));
	link.addEventListener("click", (event) => {
		event.preventDefault();
		onOpen();
	});
	list.append(h("li", {}, link));
}

// 歯車は、文字(⚙)にもアイコンフォントにもしない。どちらも、フォントを読む分だけ最初の描画のレイアウトが長くかかる
function gearIcon(): SVGSVGElement {
	const icon = svgElement("svg", {viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "aria-hidden": "true"});
	icon.append(
		// 8枚の歯は、円周を8等分する破線で描く。ずらして、上下左右に歯が向くようにする
		svgElement("circle", {cx: "8", cy: "8", r: "6", "stroke-width": "3.2", "stroke-dasharray": "2.5 2.212", "stroke-dashoffset": "1.25"}),
		svgElement("circle", {cx: "8", cy: "8", r: "3.8", "stroke-width": "3.2"}),
	);
	return icon;
}

function svgElement<K extends keyof SVGElementTagNameMap>(tagName: K, attributes: Record<string, string>): SVGElementTagNameMap[K] {
	const element = document.createElementNS("http://www.w3.org/2000/svg", tagName);
	for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
	return element;
}
