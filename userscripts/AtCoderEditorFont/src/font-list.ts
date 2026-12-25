import {type FontGroup, readInstalledFonts} from "./installed-fonts";

/** 先頭の行の「↑」と、最後の行の「↓」は、場所だけを空ける。 */
const STYLE = `.font-list { white-space: nowrap; }
.font-list select { width: 14em; }
.font-list button { width: 2em; }
.font-list div:first-child > [title="Move up"], .font-list div:last-child > [title="Move down"] { visibility: hidden; }`;

function createButton(text: string, title: string, onClick: () => void): HTMLButtonElement {
	const button = document.createElement("button");
	Object.assign(button, {type: "button", textContent: text, title});
	button.addEventListener("click", onClick);
	return button;
}

const createOption = (name: string): HTMLOptionElement =>
	Object.assign(document.createElement("option"), {value: name, textContent: name || "Select…"});

function createGroup({label, names}: FontGroup): HTMLOptGroupElement {
	const group = document.createElement("optgroup");
	group.label = label;
	group.append(...names.map(createOption));
	return group;
}

/** PC のフォントを、優先する順に並べる欄。フォントの一覧を読めなければ、onUnavailable を呼ぶ。 */
export function createFontList(initial: readonly string[], onChange: (names: readonly string[]) => void, onUnavailable: () => void): HTMLElement {
	const control = document.createElement("div");
	control.className = "font-list";
	const rows = document.createElement("div");
	let groups: readonly FontGroup[] = [];

	const selects = (): readonly HTMLSelectElement[] => [...rows.querySelectorAll("select")];
	const notify = (): void => onChange(selects().map(({value}) => value).filter(name => name !== ""));

	/** 一覧に無いフォントも、選んである間は残す。 */
	const fill = (select: HTMLSelectElement, name: string): void => {
		const isListed = groups.some(({names}) => names.includes(name));
		select.replaceChildren(...isListed ? [] : [createOption(name)], ...groups.map(createGroup));
		select.value = name;
	};

	/** 一覧は、初めて要るときに読む。ブラウザは、利用者が操作したときにしか許可を求めない。 */
	const load = async (): Promise<void> => {
		const progress = document.createElement("progress");
		const loading = document.createElement("div");
		loading.append(progress, " Loading fonts…");
		add.replaceWith(loading);
		control.inert = true;
		groups = await readInstalledFonts(ratio => {
			progress.value = ratio;
		});
		control.inert = false;
		loading.replaceWith(add);
		for (const select of selects()) fill(select, select.value);
	};

	const open = async (select: HTMLSelectElement): Promise<void> => {
		try {
			if (groups.length === 0) await load();
		} catch {
			// 許可されなかった
			onUnavailable();
			return;
		}
		select.focus();
		try {
			select.showPicker();
		} catch {
			// 押してから時間がたつと、ブラウザが開かせない。もう一度押すと開く
		}
	};

	const addRow = (name: string): HTMLSelectElement => {
		const select = document.createElement("select");
		fill(select, name);
		select.addEventListener("change", notify);
		for (const type of ["mousedown", "keydown"]) select.addEventListener(type, event => {
			if (groups.length > 0 || event instanceof KeyboardEvent && !["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) return;
			event.preventDefault();
			void open(select);
		});

		const row = document.createElement("div");
		const createRowButton = (text: string, title: string, edit: () => void): HTMLButtonElement => createButton(text, title, () => {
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
