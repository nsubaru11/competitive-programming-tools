import type {Label, LabelTree} from "../domain/label";
import {h} from "./dom";

/** ラベルを、階層か名前から選ぶ欄。 */
export interface LabelPicker {
	readonly element: HTMLElement;

	/** 選んだラベルに印を付け、今の条件に合う問題の数をラベルごとに書く。solved は、そのうち AC した数。AC の記録が無ければ null。 */
	update(selected: readonly string[], counts: ReadonlyMap<string, number>, solved: ReadonlyMap<string, number> | null): void;
}

type Row = {readonly id: string; readonly input: HTMLInputElement; readonly count: HTMLElement; readonly element: HTMLElement};

/** 広い画面では、欄を結果の横に開いたまま置く。style.css の値とそろえる。 */
const WIDE = "(min-width: 960px)";

export function createLabelPicker(tree: LabelTree, onToggle: (id: string, isSelected: boolean) => void): LabelPicker {
	let selected: readonly string[] = [];
	let counts: ReadonlyMap<string, number> = new Map();
	let solved: ReadonlyMap<string, number> | null = null;

	const showState = ({id, input, count, element}: Row): void => {
		const number = counts.get(id) ?? 0;
		input.checked = selected.includes(id);
		// 閉じた枝の中に選んだラベルがあることを、先祖の印で示す
		input.indeterminate = !input.checked && selected.some(other => tree.lineageOf(other).has(id));
		const text = `${solved === null ? "" : `${(solved.get(id) ?? 0).toLocaleString()} / `}${number.toLocaleString()}`;
		// 数百の欄があるので、変わったものだけを書く
		if (count.textContent !== text) count.textContent = text;
		element.classList.toggle("none", number === 0);
	};
	const createRow = ({id, name}: Label, path: readonly string[]): Row => {
		const input = h("input", {type: "checkbox"});
		const count = h("span", {class: "count"});
		input.addEventListener("change", () => onToggle(id, input.checked));
		return {id, input, count, element: h("label", {class: "label"}, input, h("span", {}, name, path.length === 0 ? null : h("small", {}, path.join(" › "))), count)};
	};

	const treeRows: Row[] = [];
	const branches: {readonly id: string; readonly list: HTMLElement; readonly setOpen: (isOpen: boolean) => void}[] = [];
	const createItem = (label: Label): HTMLLIElement => {
		const row = createRow(label, []);
		treeRows.push(row);
		const children = tree.childrenOf(label.id);
		if (children.length === 0) return h("li", {}, row.element);
		const toggle = h("button", {type: "button", "aria-label": `${label.name}の下のラベル`});
		const list = h("ul", {}, ...children.map(createItem));
		const setOpen = (isOpen: boolean): void => {
			list.hidden = !isOpen;
			list.classList.toggle("fresh", isOpen);
			toggle.ariaExpanded = String(isOpen);
		};
		setOpen(false);
		toggle.addEventListener("click", () => setOpen(toggle.ariaExpanded === "false"));
		// 大きなラベルを選んだら、その中から絞り込めるように開く
		row.input.addEventListener("change", () => setOpen(true));
		branches.push({id: label.id, list, setOpen});
		return h("li", {}, toggle, row.element, list);
	};
	const whole = h("ul", {class: "tree"}, ...tree.roots.map(createItem));

	/** ラベルが閉じた枝の中にしか無ければ、いちばん上から開いて見えるようにする。 */
	const reveal = (id: string): void => {
		const isShown = treeRows.some(row => row.id === id && row.element.closest("ul[hidden]") === null);
		if (isShown) return;
		let list = treeRows.find(row => row.id === id)?.element.closest("ul");
		while (list && list !== whole) {
			branches.find(branch => branch.list === list)!.setOpen(true);
			list = list.parentElement!.closest("ul");
		}
	};

	let matchRows: readonly Row[] = [];
	const matches = h("ul", {class: "matches", hidden: true});
	const nothing = h("p", {role: "status"});
	/** 0件になったことと、0件ではなくなったことを知らせる。0件ではなくなったことは、画面では一覧で分かるので、読み上げだけにする。 */
	const showNothing = (isNothing: boolean): void => {
		nothing.className = isNothing ? "nothing" : "for-reader";
		const text = isNothing ? "当てはまるラベルがありません。" : nothing.textContent === "" ? "" : "当てはまるラベルがあります。";
		// 同じ文を書き直すと、入力のたびに読み上げられる
		if (nothing.textContent !== text) nothing.textContent = text;
	};
	showNothing(false);
	const input = h("input", {type: "search", placeholder: "ラベルの名前で探す", "aria-label": "ラベルの名前で探す"});
	input.addEventListener("input", () => {
		const isSearching = input.value.trim() !== "";
		matchRows = tree.search(input.value).map(label => createRow(label, tree.pathOf(label.id)));
		matches.replaceChildren(...matchRows.map(({element}) => h("li", {}, element)));
		matchRows.forEach(showState);
		whole.hidden = isSearching;
		// 検索をやめて階層に戻ったときに、開いてあった枝が動かないようにする
		for (const {list} of branches) list.classList.remove("fresh");
		matches.hidden = !isSearching;
		showNothing(isSearching && matchRows.length === 0);
	});

	const element = h("details", {class: "picker"}, h("summary", {}, "ラベルを選ぶ"), input, nothing, matches, whole);
	const wide = matchMedia(WIDE);
	const fit = (): void => {
		element.open = wide.matches;
	};
	wide.addEventListener("change", fit);
	fit();
	return {
		element,
		update: (nextSelected, nextCounts, nextSolved) => {
			const added = nextSelected.filter(id => !selected.includes(id));
			selected = nextSelected;
			counts = nextCounts;
			solved = nextSolved;
			[...treeRows, ...matchRows].forEach(showState);
			added.forEach(reveal);
		},
	};
}
