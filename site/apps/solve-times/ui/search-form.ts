import {isUserId} from "../domain/user-id";
import {h} from "./dom";

export type SearchHandlers = {
	readonly onSearch: (user: string) => void;
	/** ID に使えない文字が入っていたとき。 */
	readonly onInvalid: () => void;
};

export interface SearchForm {
	readonly element: HTMLFormElement;

	/** 入力欄に ID を入れる。 */
	fill(user: string): void;

	/** 入力の候補を入れ替える。 */
	suggest(users: readonly string[]): void;
}

export function createSearchForm({onSearch, onInvalid}: SearchHandlers): SearchForm {
	const input = h("input", {id: "user", name: "user", list: "users", autocomplete: "off", autocapitalize: "off", spellcheck: "false", enterkeyhint: "go", required: true});
	const suggestions = h("datalist", {id: "users"});
	const element = h("form", {class: "search"}, h("label", {for: "user"}, "AtCoder の ID"), input, suggestions, h("button", {class: "button primary"}, "表示"));
	element.addEventListener("submit", event => {
		event.preventDefault();
		const user = input.value.trim();
		if (!isUserId(user)) {
			onInvalid();
			return;
		}
		// スマートフォンの画面のキーボードを閉じ、グラフが見えるようにする。PC では、続けて打ち直せるように残す
		if (matchMedia("(pointer: coarse)").matches) input.blur();
		onSearch(user);
	});
	return {
		element,
		fill: user => {
			input.value = user;
		},
		suggest: users => suggestions.replaceChildren(...users.map(value => h("option", {value}))),
	};
}
