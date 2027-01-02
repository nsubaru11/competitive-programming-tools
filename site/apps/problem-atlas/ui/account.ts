import {createUserField, type RecentUsers} from "@cp-tools/shared/site";
import {closeScreenKeyboard, h} from "./dom";

/** AtCoder の ID の欄と、読み取りの様子。 */
export interface Account {
	readonly element: HTMLElement;

	/** 文だけを出し、バーを隠す。 */
	show(message: string, isError?: boolean): void;

	/** 文の横にバーを出す。ratio は 0〜1。 */
	progress(ratio: number): void;

	/** 確定した ID を、正しい表記に書き換える。別の ID を打ち始めていたら、そのままにする。 */
	correct(user: string): void;
}

/** onEnter には、入力を終えた ID を渡す。欄を空にしたときは、空の文字列にする。 */
export function createAccount(user: string, recent: RecentUsers, onEnter: (user: string) => void): Account {
	const input = h("input", {id: "user", type: "text", value: user, placeholder: "AtCoder の ID", "aria-label": "AtCoder の ID", autocomplete: "off", autocapitalize: "off", spellcheck: "false", enterkeyhint: "go"});
	const clear = h("button", {type: "button", class: "clear", "aria-label": "ID を消す"}, "×");
	const message = h("p", {role: "status"});
	const bar = h("progress", {max: 1, "aria-label": "提出の読み取りの進み具合"});
	const percent = h("span", {});
	const loading = h("div", {class: "loading", hidden: true}, bar, percent);
	const form = h("form", {}, createUserField(input, recent), clear);
	const fit = (): void => {
		clear.hidden = input.value === "";
	};
	let entered = user;
	const enter = (): void => {
		fit();
		entered = input.value.trim();
		onEnter(entered);
	};
	input.addEventListener("input", fit);
	// Enter を押さずに欄を離れることもある。履歴の候補へ移っただけなら、まだ確定しない
	form.addEventListener("focusout", event => {
		if (!form.contains(event.relatedTarget as Node | null) && input.value.trim() !== entered) enter();
	});
	form.addEventListener("submit", event => {
		event.preventDefault();
		enter();
		closeScreenKeyboard(input);
	});
	clear.addEventListener("click", () => {
		input.value = "";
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
		correct: value => {
			if (input.value.trim() === entered) input.value = value;
			entered = value;
		},
	};
}
