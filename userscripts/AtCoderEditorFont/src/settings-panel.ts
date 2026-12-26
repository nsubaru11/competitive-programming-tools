import type {AceEditor} from "./font";
import {createFontList} from "./font-list";

/** Ace の設定画面の付け方に合わせた ID。 */
const CONTROL_ID = "-fontFamily";

/** フォントの名前を入力する欄。PC のフォントの一覧を読めないときに使う。 */
function createTextInput(editor: AceEditor, siteFont: string): HTMLInputElement {
	const input = document.createElement("input");
	input.id = CONTROL_ID;
	input.value = editor.getOption("fontFamily") ?? "";
	input.placeholder = siteFont;
	input.size = 30;
	input.spellcheck = false;
	input.addEventListener("change", () => editor.setOption("fontFamily", input.value));
	return input;
}

function createControl(editor: AceEditor, siteFont: string): HTMLElement {
	if (!window.queryLocalFonts) return createTextInput(editor, siteFont);
	const list = createFontList(
		(editor.getOption("fontFamily") ?? "").split(",").map(name => name.trim()).filter(name => name !== ""),
		names => editor.setOption("fontFamily", names.join(", ")),
		() => list.replaceWith(createTextInput(editor, siteFont)),
	);
	list.id = CONTROL_ID;
	return list;
}

function createFontRow(editor: AceEditor, siteFont: string): HTMLTableRowElement {
	const label = document.createElement("label");
	label.htmlFor = CONTROL_ID;
	label.textContent = "Font Family";

	const row = document.createElement("tr");
	row.className = "ace_optionsMenuEntry";
	row.style.verticalAlign = "top";
	for (const element of [label, createControl(editor, siteFont)]) row.insertCell().append(element);
	return row;
}

/** 設定画面を開くたびに、Font Size の下にフォントの欄を足す。保存とリセットは、AtCoder の Save と Reset が、ほかの設定と一緒に行う。 */
export function addFontRow(editor: AceEditor, siteFont: string): void {
	new MutationObserver(() => {
		const sizeRow = document.getElementById("fontSize-label")?.closest("tr");
		if (sizeRow && !document.getElementById(CONTROL_ID)) sizeRow.after(createFontRow(editor, siteFont));
	}).observe(document.body, {childList: true});
}
