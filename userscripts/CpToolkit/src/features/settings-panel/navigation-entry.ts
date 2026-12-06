import {h, injectStyle} from "@ui/element";
import css from "./navigation-entry.css" with {type: "text"};

/** サイトのメニューに設定画面へのリンクを追加する。メニューが見つからないページでは何もしない。 */
export function addNavigationEntry(listSelectors: readonly string[], label: string, onOpen: () => void): void {
	const list = listSelectors.map((selector) => document.querySelector(selector)).find((element) => element !== null);
	if (!list) return;
	injectStyle(css);
	// 歯車は、文字(⚙)にもアイコンフォントにも、SVG の要素にもしない。フォントは読む分だけ最初の描画のレイアウトが長くかかり、要素は組み立てる分だけ DOM の操作が増える。CSS の mask で描く
	const gear = h("span", {className: "cp-gear"});
	const link = h("a", {href: "#"}, h("span", {className: "cp-settings-entry"}, gear, label));
	link.addEventListener("click", (event) => {
		event.preventDefault();
		onOpen();
	});
	list.append(h("li", {}, link));
}
