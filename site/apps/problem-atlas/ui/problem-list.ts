import type {Entry, Found} from "../domain/search";
import {h} from "./dom";
import {createProblemRow, type ProblemRow, type RowOptions} from "./problem-row";

/** 一度に並べる件数。 */
const PAGE = 50;

/** 見つかった問題の一覧。 */
export interface ProblemList {
	readonly element: HTMLElement;

	/** 並べる問題を入れ替える。 */
	show(found: Found, options: RowOptions): void;

	/** 行を開かなくても、ラベルを見せるかを切り替える。並べた行と、開いた行はそのままにする。 */
	reveal(isRevealed: boolean): void;
}

export function createProblemList(): ProblemList {
	const lists = h("div", {});
	const more = h("button", {type: "button", class: "button more"});
	let rest: readonly {readonly entry: Entry; readonly list: HTMLElement}[] = [];
	let rows: ProblemRow[] = [];
	let options: RowOptions;

	/** 足した行を返す。 */
	const addRows = (): readonly ProblemRow[] => {
		const added = rest.slice(0, PAGE).map(({entry, list}) => {
			// 1件も並ばない間に、見出しだけが出ないようにする
			if (!list.isConnected) lists.append(list);
			const row = createProblemRow(entry, options);
			list.querySelector(".list")!.append(row.element);
			return row;
		});
		rows.push(...added);
		rest = rest.slice(PAGE);
		more.hidden = rest.length === 0;
		more.textContent = `続きを表示（残り ${rest.length.toLocaleString()}問）`;
		return added;
	};
	more.addEventListener("click", () => {
		// 続けて Tab を押したときに、足した分を飛び越さないようにする。解法が無い問題は開けないので、題名のリンクに移る
		addRows()[0]?.element.querySelector<HTMLElement>("summary, .title a")?.focus({preventScroll: true});
	});
	return {
		element: h("div", {class: "problems"}, lists, more),
		show: ({together, apart}, nextOptions) => {
			options = nextOptions;
			const group = (entries: readonly Entry[], heading: string | null): typeof rest => {
				const list = h("section", {}, heading === null ? null : h("h2", {}, heading), h("div", {class: "list"}));
				return entries.map(entry => ({entry, list}));
			};
			rest = apart.length === 0 ? group(together, null) : [
				...group(together, `1つの解法に、ラベルがそろう問題（${together.length.toLocaleString()}問）`),
				...group(apart, `ラベルが別々の解法にある問題（${apart.length.toLocaleString()}問）`),
			];
			lists.replaceChildren();
			rows = [];
			addRows();
		},
		reveal: isRevealed => {
			options = {...options, isRevealed};
			for (const row of rows) row.reveal(isRevealed);
		},
	};
}
