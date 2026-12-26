import {h} from "./dom";

export type AccountHandlers = {
	readonly onLoad: (user: string) => void;
	readonly onClear: () => void;
};

/** AtCoder の ID を入れて、AC の記録を読む欄。 */
export interface Account {
	readonly element: HTMLElement;
	/** 文だけを出し、バーを隠す。user は、記録を表示している人。いなければ null。 */
	update(user: string | null, message: string, isError?: boolean): void;
	/** 文の横にバーを出す。ratio は 0〜1。 */
	progress(ratio: number): void;
}

export function createAccount({onLoad, onClear}: AccountHandlers): Account {
	const input = h("input", {type: "text", placeholder: "AtCoder の ID", "aria-label": "AtCoder の ID", autocomplete: "off", autocapitalize: "off", spellcheck: "false", enterkeyhint: "go", pattern: "\\w+", title: "英数字と _ で入れてください。", required: true});
	const submit = h("button", {class: "button"}, "AC を読む");
	const clear = h("button", {type: "button", class: "button"}, "記録を消す");
	const message = h("p", {role: "status"});
	const bar = h("progress", {max: 1, "aria-label": "提出の読み取りの進み具合"});
	const percent = h("span", {});
	const loading = h("div", {class: "loading", hidden: true}, bar, percent);
	const form = h("form", {}, input, submit, clear);
	form.addEventListener("submit", event => {
		event.preventDefault();
		input.blur();
		onLoad(input.value);
	});
	clear.addEventListener("click", onClear);
	let shown: string | null = null;
	return {
		element: h("div", {class: "account"}, form, message, loading),
		update: (user, text, isError = false) => {
			// 入力の途中の文字を消さないように、人が変わったときだけ書き換える
			if (user !== shown) input.value = user ?? "";
			shown = user;
			submit.textContent = user === null ? "AC を読む" : "更新";
			clear.hidden = user === null;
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
	};
}
