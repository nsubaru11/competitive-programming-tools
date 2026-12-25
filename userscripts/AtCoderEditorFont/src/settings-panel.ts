import type {AceEditor} from "./font";
import {readInstalledFonts} from "./installed-fonts";

/** Ace の設定画面の付け方に合わせた ID。 */
const FONT_ID = "-fontFamily";
const JAPANESE_FONT_ID = "-japaneseFont";

function createRow(id: string, name: string, control: HTMLElement): HTMLTableRowElement {
	const label = document.createElement("label");
	label.htmlFor = control.id = id;
	label.textContent = name;
	label.style.marginRight = "4px";
	const row = document.createElement("tr");
	row.className = "ace_optionsMenuEntry";
	for (const element of [label, control]) row.insertCell().append(element);
	return row;
}

/** 書体の名前を入力する欄。端末の書体の一覧を読めないときに使う。 */
function createTextRow(editor: AceEditor, siteFont: string): HTMLTableRowElement {
	const input = document.createElement("input");
	input.value = editor.getOption("fontFamily") ?? "";
	input.placeholder = siteFont;
	input.size = 30;
	input.spellcheck = false;
	input.addEventListener("change", () => editor.setOption("fontFamily", input.value));
	return createRow(FONT_ID, "Font Family", input);
}

/** 空の名前は、元の書体を表す。一覧に無い書体を使っているときは、その名前を後ろに足す。 */
function fill(select: HTMLSelectElement, names: readonly string[], current: string): void {
	const options = new Set(["", ...names, current]);
	select.replaceChildren(...Array.from(options, name => Object.assign(document.createElement("option"), {value: name, textContent: name || "Default"})));
	select.value = current;
}

/** 端末の書体から選ぶ欄。英数字と日本語に分ける。 */
function createSelectRows(editor: AceEditor, siteFont: string): readonly HTMLTableRowElement[] {
	const font = document.createElement("select");
	const japaneseFont = document.createElement("select");
	const selects = [font, japaneseFont];
	const rows = [createRow(FONT_ID, "Font Family", font), createRow(JAPANESE_FONT_ID, "Japanese Font", japaneseFont)];

	const show = (monospaced: readonly string[], japanese: readonly string[]): void => {
		const [first = "", ...others] = (editor.getOption("fontFamily") ?? "").split(",").map(name => name.trim());
		fill(font, monospaced, first);
		fill(japaneseFont, japanese, others.join(", "));
	};
	show([], []);

	/** 一覧は、欄を初めて開くときに読む。ブラウザは、利用者が操作したときにしか許可を求めない。 */
	const unread = new AbortController();
	const read = async (event: Event, select: HTMLSelectElement): Promise<void> => {
		if (event instanceof KeyboardEvent && !["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) return;
		event.preventDefault();
		unread.abort();
		for (const {options} of selects) for (const option of options) option.textContent = "Loading…";
		try {
			const {monospaced, japanese} = await readInstalledFonts();
			show(monospaced, japanese);
		} catch {
			// 許可されなかった
			rows[0]!.before(createTextRow(editor, siteFont));
			for (const row of rows) row.remove();
			return;
		}
		select.focus();
		try {
			select.showPicker();
		} catch {
			// 許可を求めた後などは、ブラウザが開かせない。もう一度押すと開く
		}
	};
	for (const select of selects) {
		select.style.width = "15em";
		select.addEventListener("change", () => editor.setOption("fontFamily", japaneseFont.value === "" ? font.value : `${font.value}, ${japaneseFont.value}`));
		for (const type of ["mousedown", "keydown"]) select.addEventListener(type, event => void read(event, select), {signal: unread.signal});
	}
	return rows;
}

/** 設定画面を開くたびに、Font Size の下に書体の欄を足す。保存とリセットは、AtCoder の Save と Reset が、ほかの設定と一緒に行う。 */
export function addFontRows(editor: AceEditor, siteFont: string): void {
	new MutationObserver(() => {
		const sizeRow = document.getElementById("fontSize-label")?.closest("tr");
		if (!sizeRow || document.getElementById(FONT_ID)) return;
		sizeRow.after(...window.queryLocalFonts ? createSelectRows(editor, siteFont) : [createTextRow(editor, siteFont)]);
	}).observe(document.body, {childList: true});
}
