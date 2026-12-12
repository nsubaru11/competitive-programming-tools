import {h, injectStyle} from "@ui/element";
import css from "./gear.css" with {type: "text"};

/** CP Toolkit の歯車。文字(⚙)にもアイコンフォントにも、SVG の要素にもしない。
 * フォントは読む分だけ最初の描画のレイアウトが長くかかり、要素は組み立てる分だけ DOM の操作が増える。CSS の mask で描く。 */
export function gearIcon(): HTMLSpanElement {
	injectStyle(css);
	return h("span", {className: "cp-gear"});
}
