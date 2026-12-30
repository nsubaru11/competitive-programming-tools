import {closeScreenKeyboard, h} from "./dom";

/** AtCoder の ID の欄と、読み取りの様子。 */
export interface Account {
	readonly element: HTMLElement;
	/** 文だけを出し、バーを隠す。 */
	show(message: string, isError?: boolean): void;
	/** 文の横にバーを出す。ratio は 0〜1。 */
	progress(ratio: number): void;
	/** 入力の候補を入れ替える。 */
	suggest(users: readonly string[]): void;
}

/** onEnter には、入力を終えた ID を渡す。欄を空にしたときは、空の文字列にする。 */
export function createAccount(user: string, onEnter: (user: string) => void): Account {
	const input = h("input", {id: "user", type: "text", value: user, list: "users", placeholder: "AtCoder の ID", "aria-label": "AtCoder の ID", autocomplete: "off", autocapitalize: "off", spellcheck: "false", enterkeyhint: "go"});
	const suggestions = h("datalist", {id: "users"});
	const clear = h("button", {type: "button", "aria-label": "ID を消す"}, "×");
	const message = h("p", {role: "status"});
	const bar = h("progress", {max: 1, "aria-label": "提出の読み取りの進み具合"});
	const percent = h("span", {});
	const loading = h("div", {class: "loading", hidden: true}, bar, percent);
	const form = h("form", {}, input, suggestions, clear);
	const fit = (): void => {
		clear.hidden = input.value === "";
	};
	const enter = (): void => onEnter(input.value.trim());
	input.addEventListener("input", fit);
	// 候補から選んだときのように、Enter を押さずに欄を離れることもある
	input.addEventListener("change", enter);
	form.addEventListener("submit", event => {
		event.preventDefault();
		closeScreenKeyboard(input);
		enter();
	});
	clear.addEventListener("click", () => {
		input.value = "";
		fit();
		input.focus();
		enter();
	});
	fit();
	return {
		element: h("div", {class: "account"}, form, message, loading),
		show: (text, isError = false) => {
			message.textContent = text;
			message.hidden = text === "";
			message.classList.toggle("error", isError);
			loading.hidden = true;
		},
		progress: ratio => {
			loading.hidden = false;
			bar.value = ratio;
			percent.textContent = `${Math.floor(ratio * 100)}%`;
		},
		suggest: users => suggestions.replaceChildren(...users.map(value => h("option", {value}))),
	};
}
