// ==UserScript==
// @name        AtCoder Editor Font
// @namespace   https://github.com/nsubaru11
// @version     1.0.0
// @description AtCoder のエディタの設定画面（カスタマイズ）に、書体（フォント）を選ぶ欄を足します。端末に入っている書体を、英数字用と日本語用に分けて指定できます。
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
	var cssFamily = (name) => CSS.escape(name.trim().replace(/^["']|["']$/g, ""));
	var styleOf = (families) => `${EDITORS} { font-family: ${families} !important; }
${EDITORS} .ace_content { font-variant-ligatures: none; }`;

	function enableFontFamily(editor, siteFont) {
		const {renderer} = editor;
		const sheet = document.createElement("style");
		document.head.append(sheet);
		const {fontFamily} = renderer.$options;
		const siteFamilies = siteFont.split(",").slice(0, -1);
		fontFamily.set = (names = "") => {
			const [first = "", ...others] = names.split(",").map(cssFamily);
			const families = others.filter((family) => family !== "");
			if (first !== "") families.unshift(first);
			else if (families.length > 0) families.unshift(...siteFamilies);
			sheet.textContent = families.length === 0 ? "" : styleOf([...families, siteFont].join(", "));
			renderer.updateFontSize();
		};
		fontFamily.set(editor.getOption("fontFamily"));
		editor.$fontFamily = null;
	}

	// AtCoderEditorFont/src/installed-fonts.ts
	async function readInstalledFonts() {
		const faces = (await window.queryLocalFonts?.()) ?? [];
		const context = document.createElement("canvas").getContext("2d");
		if (!context || faces.length === 0) throw new Error("端末の書体を読めません");
		const measure = (families, text) => {
			context.font = `100px ${families}`;
			return context.measureText(text);
		};
		const shape = (families, text) => {
			const {
				width,
				actualBoundingBoxLeft,
				actualBoundingBoxRight,
				actualBoundingBoxAscent,
				actualBoundingBoxDescent,
			} = measure(families, text);
			return [
				width,
				actualBoundingBoxLeft,
				actualBoundingBoxRight,
				actualBoundingBoxAscent,
				actualBoundingBoxDescent,
			].join();
		};
		const draws = (name, text) =>
			["serif", "monospace"].some(
				(generic) => shape(`${CSS.escape(name)}, ${generic}`, text) !== shape(generic, text),
			);
		const isMonospaced = (name) => measure(CSS.escape(name), ";").width === measure(CSS.escape(name), "W").width;
		const families = [...Map.groupBy(faces, ({family}) => family)].map(([family, all]) => {
			const styles = [...new Set(all.map(({style}) => style))].filter((style) => !/italic|oblique/i.test(style));
			return {family, styles: styles.length > 1 ? styles.filter((style) => style !== "Regular") : []};
		});
		const namesFor = (text, accepts = (_name) => true) =>
			families
				.filter(({family}) => draws(family, text) && accepts(family))
				.flatMap(({family, styles}) => [
					family,
					...styles.map((style) => `${family} ${style}`).filter((name) => draws(name, text)),
				])
				.sort((a, b) => a.localeCompare(b));
		return {monospaced: namesFor(";W", isMonospaced), japanese: namesFor("あ")};
	}

	// AtCoderEditorFont/src/settings-panel.ts
	var FONT_ID = "-fontFamily";
	var JAPANESE_FONT_ID = "-japaneseFont";

	function createRow(id, name, control) {
		const label = document.createElement("label");
		label.htmlFor = control.id = id;
		label.textContent = name;
		label.style.marginRight = "4px";
		const row = document.createElement("tr");
		row.className = "ace_optionsMenuEntry";
		for (const element of [label, control]) row.insertCell().append(element);
		return row;
	}

	function createTextRow(editor, siteFont) {
		const input = document.createElement("input");
		input.value = editor.getOption("fontFamily") ?? "";
		input.placeholder = siteFont;
		input.size = 30;
		input.spellcheck = false;
		input.addEventListener("change", () => editor.setOption("fontFamily", input.value));
		return createRow(FONT_ID, "Font Family", input);
	}

	function fill(select, names, current) {
		const options = new Set(["", ...names, current]);
		select.replaceChildren(
			...Array.from(options, (name) =>
				Object.assign(document.createElement("option"), {value: name, textContent: name || "Default"}),
			),
		);
		select.value = current;
	}

	function createSelectRows(editor, siteFont) {
		const font = document.createElement("select");
		const japaneseFont = document.createElement("select");
		const selects = [font, japaneseFont];
		const rows = [
			createRow(FONT_ID, "Font Family", font),
			createRow(JAPANESE_FONT_ID, "Japanese Font", japaneseFont),
		];
		const show = (monospaced, japanese) => {
			const [first = "", ...others] = (editor.getOption("fontFamily") ?? "")
				.split(",")
				.map((name) => name.trim());
			fill(font, monospaced, first);
			fill(japaneseFont, japanese, others.join(", "));
		};
		show([], []);
		const unread = new AbortController();
		const read = async (event, select) => {
			if (event instanceof KeyboardEvent && !["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) return;
			event.preventDefault();
			unread.abort();
			for (const {options} of selects) for (const option of options) option.textContent = "Loading…";
			try {
				const {monospaced, japanese} = await readInstalledFonts();
				show(monospaced, japanese);
			} catch {
				rows[0].before(createTextRow(editor, siteFont));
				for (const row of rows) row.remove();
				return;
			}
			select.focus();
			try {
				select.showPicker();
			} catch {
			}
		};
		for (const select of selects) {
			select.style.width = "15em";
			select.addEventListener("change", () =>
				editor.setOption(
					"fontFamily",
					japaneseFont.value === "" ? font.value : `${font.value}, ${japaneseFont.value}`,
				),
			);
			for (const type of ["mousedown", "keydown"])
				select.addEventListener(type, (event) => void read(event, select), {signal: unread.signal});
		}
		return rows;
	}

	function addFontRows(editor, siteFont) {
		new MutationObserver(() => {
			const sizeRow = document.getElementById("fontSize-label")?.closest("tr");
			if (!sizeRow || document.getElementById(FONT_ID)) return;
			sizeRow.after(
				...(window.queryLocalFonts ? createSelectRows(editor, siteFont) : [createTextRow(editor, siteFont)]),
			);
		}).observe(document.body, {childList: true});
	}

	// AtCoderEditorFont/src/main.ts
	var element = document.querySelector("#editor, #submission-code");
	var editor = element?.env?.editor;
	if (element && editor) {
		const siteFont = getComputedStyle(element).fontFamily;
		enableFontFamily(editor, siteFont);
		addFontRows(editor, siteFont);
	}
})();
