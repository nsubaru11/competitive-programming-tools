import type {AceEditor} from "./font";

/** Ace の設定画面の付け方に合わせた ID。 */
const INPUT_ID = "-fontFamily";

function createFontRow(editor: AceEditor, siteFont: string): HTMLTableRowElement {
	const label = document.createElement("label");
	label.htmlFor = INPUT_ID;
	label.textContent = "Font Family";
	const input = document.createElement("input");
	input.id = INPUT_ID;
	input.value = editor.getOption("fontFamily") ?? "";
	input.placeholder = siteFont;
	input.size = 30;
	input.spellcheck = false;
	input.addEventListener("change", () => editor.setOption("fontFamily", input.value));

	const row = document.createElement("tr");
	row.className = "ace_optionsMenuEntry";
	for (const control of [label, input]) row.insertCell().append(control);
	return row;
}

/** 設定画面を開くたびに、Font Size の下に書体の欄を足す。保存とリセットは、AtCoder の Save と Reset が、ほかの設定と一緒に行う。 */
export function addFontRow(editor: AceEditor, siteFont: string): void {
	new MutationObserver(() => {
		const sizeRow = document.getElementById("fontSize-label")?.closest("tr");
		if (sizeRow && !document.getElementById(INPUT_ID)) sizeRow.after(createFontRow(editor, siteFont));
	}).observe(document.body, {childList: true});
}
