import {h} from "./dom";

/** 検索の結果と、読んでいる間の進み具合を伝える欄。 */
export interface Status {
	readonly element: HTMLElement;

	/** 文だけを出し、バーを隠す。 */
	show(text: string, isError?: boolean): void;

	/** 文とバーを出す。ratio は 0〜1 で、全体の量がまだ分からないときは null。 */
	progress(text: string, ratio: number | null): void;
}

export function createStatus(): Status {
	const bar = h("progress", {max: 1, "aria-label": "取得の進み具合"});
	const percent = h("span", {class: "percent"});
	const loading = h("div", {class: "loading", hidden: true}, bar, percent);
	const text = h("p", {role: "status"});
	return {
		element: h("div", {class: "status"}, loading, text),
		show: (message, isError = false) => {
			loading.hidden = true;
			text.classList.toggle("error", isError);
			text.textContent = message;
		},
		progress: (message, ratio) => {
			loading.hidden = false;
			if (ratio === null) bar.removeAttribute("value");
			else bar.value = ratio;
			percent.textContent = ratio === null ? "" : `${Math.floor(ratio * 100)}%`;
			text.classList.remove("error");
			text.textContent = message;
		},
	};
}
