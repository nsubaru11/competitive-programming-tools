import {createUserField, type RecentUsers} from "@cp-tools/shared/site";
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

	/** 入力した ID を、正しい表記に書き換える。別の ID を打ち始めていたら、そのままにする。 */
	correct(entered: string, user: string): void;
}

export function createSearchForm(recent: RecentUsers, {onSearch, onInvalid}: SearchHandlers): SearchForm {
	const input = h("input", {id: "user", name: "user", autocomplete: "off", autocapitalize: "off", spellcheck: "false", enterkeyhint: "go", required: true});
	const element = h("form", {class: "search"}, h("label", {for: "user"}, "AtCoder の ID"), createUserField(input, recent), h("button", {class: "button primary"}, "表示"));
	element.addEventListener("submit", event => {
		event.preventDefault();
		const user = input.value.trim();
		if (!isUserId(user)) {
			onInvalid();
			return;
		}
		// スマートフォンの画面のキーボードを閉じ、グラフが見えるようにする。PC では、続けて打ち直せるように残す
		if (matchMedia("(pointer: coarse)").matches) input.blur();
		recent.add(user);
		onSearch(user);
	});
	return {
		element,
		fill: user => {
			input.value = user;
		},
		correct: (entered, user) => {
			if (input.value.trim() === entered) input.value = user;
		},
	};
}
