// ==UserScript==
// @name        AtCoder Editor Font
// @namespace   https://github.com/nsubaru11
// @version     1.0.1
// @description AtCoder のエディタの設定画面（カスタマイズ）に、フォントを選ぶ欄を足します。PC にインストールされているフォントを、優先する順に並べて指定できます。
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

	// AtCoderEditorFont/src/installed-fonts.ts
	var BUSY_LIMIT = 30;

	async function readInstalledFonts(onProgress) {
		const faces = (await window.queryLocalFonts?.()) ?? [];
		const context = document.createElement("canvas").getContext("2d");
		if (!context || faces.length === 0) throw new Error("PC のフォントを読めません");
		const measure = (families, text) => {
			context.font = `100px ${families}`;
			return context.measureText(text);
		};
		const shape = (families) => {
			const {
				width,
				actualBoundingBoxLeft,
				actualBoundingBoxRight,
				actualBoundingBoxAscent,
				actualBoundingBoxDescent,
			} = measure(families, "Wあ");
			return [
				width,
				actualBoundingBoxLeft,
				actualBoundingBoxRight,
				actualBoundingBoxAscent,
				actualBoundingBoxDescent,
			].join();
		};
		const draws = (name) =>
			["serif", "monospace"].some((generic) => shape(`${CSS.escape(name)}, ${generic}`) !== shape(generic));
		const isMonospaced = (name) => measure(CSS.escape(name), ";").width === measure(CSS.escape(name), "W").width;
		const monospaced = [];
		const proportional = [];
		const families = [...Map.groupBy(faces, ({family}) => family)].sort(([a], [b]) => a.localeCompare(b));
		let resumed = performance.now();
		for (const [index, [family, all]] of families.entries()) {
			if (performance.now() - resumed > BUSY_LIMIT) {
				onProgress(index / families.length);
				await new Promise((resolve) => setTimeout(resolve));
				resumed = performance.now();
			}
			const styles = [...new Set(all.map(({style}) => style))]
				.filter((style) => !/italic|oblique/i.test(style))
				.sort();
			const weights = styles.length > 1 ? styles.filter((style) => style !== "Regular") : [];
			const names = [family, ...weights.map((weight) => `${family} ${weight}`)].filter(draws);
			(isMonospaced(family) ? monospaced : proportional).push(...names);
		}
		return [
			{label: "Monospace", names: monospaced},
			{label: "Proportional", names: proportional},
		];
	}

	// AtCoderEditorFont/src/font-list.ts
	var STYLE = `.font-list { white-space: nowrap; }
.font-list select { width: 14em; }
.font-list button { width: 2em; }
.font-list div:first-child > [title="Move up"], .font-list div:last-child > [title="Move down"] { visibility: hidden; }`;

	function createButton(text, title, onClick) {
		const button = document.createElement("button");
		Object.assign(button, {type: "button", textContent: text, title});
		button.addEventListener("click", onClick);
		return button;
	}

	var createOption = (name) =>
		Object.assign(document.createElement("option"), {value: name, textContent: name || "Select…"});

	function createGroup({label, names}) {
		const group = document.createElement("optgroup");
		group.label = label;
		group.append(...names.map(createOption));
		return group;
	}

	function createFontList(initial, onChange, onUnavailable) {
		const control = document.createElement("div");
		control.className = "font-list";
		const rows = document.createElement("div");
		let groups = [];
		const selects = () => [...rows.querySelectorAll("select")];
		const notify = () =>
			onChange(
				selects()
					.map(({value}) => value)
					.filter((name) => name !== ""),
			);
		const fill = (select, name) => {
			const isListed = groups.some(({names}) => names.includes(name));
			select.replaceChildren(...(isListed ? [] : [createOption(name)]), ...groups.map(createGroup));
			select.value = name;
		};
		const load = async () => {
			const progress = document.createElement("progress");
			const loading = document.createElement("div");
			loading.append(progress, " Loading fonts…");
			add.replaceWith(loading);
			control.inert = true;
			groups = await readInstalledFonts((ratio) => {
				progress.value = ratio;
			});
			control.inert = false;
			loading.replaceWith(add);
			for (const select of selects()) fill(select, select.value);
		};
		const open = async (select) => {
			try {
				if (groups.length === 0) await load();
			} catch {
				onUnavailable();
				return;
			}
			select.focus();
			try {
				select.showPicker();
			} catch {
			}
		};
		const addRow = (name) => {
			const select = document.createElement("select");
			fill(select, name);
			select.addEventListener("change", notify);
			for (const type of ["mousedown", "keydown"])
				select.addEventListener(type, (event) => {
					if (
						groups.length > 0 ||
						(event instanceof KeyboardEvent && !["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key))
					)
						return;
					event.preventDefault();
					open(select);
				});
			const row = document.createElement("div");
			const createRowButton = (text, title, edit) =>
				createButton(text, title, () => {
					edit();
					notify();
				});
			row.append(
				select,
				createRowButton("↑", "Move up", () => row.previousElementSibling?.before(row)),
				createRowButton("↓", "Move down", () => row.nextElementSibling?.after(row)),
				createRowButton("×", "Remove", () => row.remove()),
			);
			rows.append(row);
			return select;
		};
		const add = createButton("+", "Add a font", () => void open(addRow("")));
		const style = document.createElement("style");
		style.textContent = STYLE;
		control.append(style, rows, add);
		for (const name of initial) addRow(name);
		return control;
	}

	// AtCoderEditorFont/src/settings-panel.ts
	var CONTROL_ID = "-fontFamily";

	function createTextInput(editor, siteFont) {
		const input = document.createElement("input");
		input.id = CONTROL_ID;
		input.value = editor.getOption("fontFamily") ?? "";
		input.placeholder = siteFont;
		input.size = 30;
		input.spellcheck = false;
		input.addEventListener("change", () => editor.setOption("fontFamily", input.value));
		return input;
	}

	function createControl(editor, siteFont) {
		if (!window.queryLocalFonts) return createTextInput(editor, siteFont);
		const list = createFontList(
			(editor.getOption("fontFamily") ?? "")
				.split(",")
				.map((name) => name.trim())
				.filter((name) => name !== ""),
			(names) => editor.setOption("fontFamily", names.join(", ")),
			() => list.replaceWith(createTextInput(editor, siteFont)),
		);
		list.id = CONTROL_ID;
		return list;
	}

	function createFontRow(editor, siteFont) {
		const label = document.createElement("label");
		label.htmlFor = CONTROL_ID;
		label.textContent = "Font Family";
		const row = document.createElement("tr");
		row.className = "ace_optionsMenuEntry";
		row.style.verticalAlign = "top";
		for (const element of [label, createControl(editor, siteFont)]) row.insertCell().append(element);
		return row;
	}

	function addFontRow(editor, siteFont) {
		new MutationObserver(() => {
			const sizeRow = document.getElementById("fontSize-label")?.closest("tr");
			if (sizeRow && !document.getElementById(CONTROL_ID)) sizeRow.after(createFontRow(editor, siteFont));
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
