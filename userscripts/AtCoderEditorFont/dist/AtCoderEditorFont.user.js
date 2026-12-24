// ==UserScript==
// @name        AtCoder Editor Font
// @namespace   https://github.com/nsubaru11
// @version     1.0.0
// @description AtCoder のエディタの設定画面（カスタマイズ）に、書体（フォント）を選ぶ欄を足します。端末に入っている書体を、名前で指定できます。
// @author      nsubaru
// @license     0BSD
// @homepageURL https://github.com/nsubaru11/competitive-programming-tools/tree/main/userscripts/AtCoderEditorFont
// @supportURL  https://github.com/nsubaru11/competitive-programming-tools/issues
// @match       https://atcoder.jp/contests/*
// @grant       none
// @run-at      document-idle
// @icon        https://atcoder.jp/favicon.ico
// @noframes
// @updateURL   https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/AtCoderEditorFont/dist/AtCoderEditorFont.user.js
// @downloadURL https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/AtCoderEditorFont/dist/AtCoderEditorFont.user.js
// ==/UserScript==

// @formatter:off
(() => {
	// AtCoderEditorFont/src/font.ts
	var EDITORS = ".ace_editor:is(#editor, #submission-code, .ace_autocomplete)";
	var cssFamilies = (names) =>
		names
			.split(",")
			.map((name) => name.trim().replace(/^["']|["']$/g, ""))
			.filter((name) => name !== "")
			.map((name) => CSS.escape(name));
	var styleOf = (families) => `${EDITORS} { font-family: ${families} !important; }
${EDITORS} .ace_content { font-variant-ligatures: none; }`;

	function enableFontFamily(editor, siteFont) {
		const {renderer} = editor;
		const sheet = document.createElement("style");
		document.head.append(sheet);
		const {fontFamily} = renderer.$options;
		fontFamily.set = (names = "") => {
			const families = cssFamilies(names);
			sheet.textContent = families.length === 0 ? "" : styleOf([...families, siteFont].join(", "));
			renderer.updateFontSize();
		};
		fontFamily.set(editor.getOption("fontFamily"));
		editor.$fontFamily = null;
	}

	// AtCoderEditorFont/src/settings-panel.ts
	var INPUT_ID = "-fontFamily";

	function createFontRow(editor, siteFont) {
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

	function addFontRow(editor, siteFont) {
		new MutationObserver(() => {
			const sizeRow = document.getElementById("fontSize-label")?.closest("tr");
			if (sizeRow && !document.getElementById(INPUT_ID)) sizeRow.after(createFontRow(editor, siteFont));
		}).observe(document.body, {childList: true});
	}

	// AtCoderEditorFont/src/main.ts
	var element = document.querySelector("#editor, #submission-code");
	var editor = element?.env?.editor;
	if (element && editor) {
		const siteFont = getComputedStyle(element).fontFamily;
		enableFontFamily(editor, siteFont);
		addFontRow(editor, siteFont);
	}
})();
