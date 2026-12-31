import type {Kind} from "../domain/contest";
import {hasSolves, type UserRecords} from "../domain/record";
import {selectRecords, seriesOf} from "../domain/series";
import {h, setChildren} from "./dom";
import {createFilters, type Conditions} from "./filters";
import {HAS_MATCH, NO_MATCH} from "./messages";
import {createPanel, type Panel} from "./panel";

/** 絞り込みの欄と、問題ごとのグラフ。 */
export interface Results {
	readonly element: HTMLElement;

	/** 記録を表示する。解いた記録が無ければ、絞り込みの欄ごと隠す。isComplete は、読み終えた記録か。 */
	show(data: UserRecords | null, isComplete: boolean): void;
}

/**
 * 記録を読む間は、読めた分が届くたびに表示を変える。
 * 開いた一覧や入力中の数が消えないように、部品は作り直さず、中身だけを入れ替える。
 */
export function createResults(): Results {
	let conditions: Conditions = {kind: "ABC", ratedOnly: false, recent: null, measure: "lap", letter: null};
	let shown: {readonly data: UserRecords; readonly isComplete: boolean} | null = null;
	let visible: readonly Panel[] = [];
	const panels = new Map<string, Panel>();
	const panelOf = (kind: Kind, letter: string): Panel => {
		const key = `${kind}-${letter}`;
		// 同じ回を、ほかの問題のグラフでも示す
		const panel = panels.get(key) ?? createPanel(kind, letter, order => visible.forEach(each => each.select(order)));
		panels.set(key, panel);
		return panel;
	};

	const filters = createFilters(changes => {
		conditions = {...conditions, ...changes};
		render();
	});
	const grid = h("div", {class: "panels"});
	const empty = h("p", {role: "status"});
	/** 0件になったことと、0件ではなくなったことを知らせる。0件ではなくなったことは、画面ではグラフで分かるので、読み上げだけにする。読み終えるまでは、0件とは言わない。 */
	const showEmpty = (count: number, isComplete: boolean): void => {
		const isEmpty = count === 0 && isComplete;
		empty.className = isEmpty ? "empty" : "for-reader";
		const text = isEmpty ? NO_MATCH : count === 0 || empty.textContent === "" ? "" : HAS_MATCH;
		// 同じ文を書き直すと、条件を変えるたびに読み上げられる
		if (empty.textContent !== text) empty.textContent = text;
	};
	const element = h("div", {hidden: true}, filters.element, empty, grid);
	/** グラフを描いたときの幅。 */
	let width = 0;

	const render = (): void => {
		element.hidden = !shown || !hasSolves(shown.data);
		if (!shown || element.hidden) return;
		const {data: {records}, isComplete} = shown;
		const {kind, measure} = conditions;
		const letters = [...seriesOf(selectRecords(records, {kind, ratedOnly: false, recent: null})).keys()];
		if (conditions.letter !== null && !letters.includes(conditions.letter)) {
			// 読んでいる途中なら、後から届くことがあるので、選んだままにする
			if (isComplete) conditions = {...conditions, letter: null};
			else letters.push(conditions.letter);
		}
		filters.update(conditions, letters.toSorted());

		const contests = selectRecords(records, conditions);
		const isSingle = conditions.letter !== null;
		const series = [...seriesOf(contests)].filter(([letter]) => !isSingle || letter === conditions.letter);
		const contents = series.map(([letter, points]) => ({panel: panelOf(kind, letter), points}));
		visible = contents.map(({panel}) => panel);
		showEmpty(visible.length, isComplete);
		grid.classList.toggle("single", isSingle);
		setChildren(grid, visible.map(panel => panel.element));
		for (const {panel, points} of contents) panel.update({points, measure, contests, isSingle});
		width = grid.clientWidth;
	};

	new ResizeObserver(() => {
		// 隠したときは描かない。もう一度表示するときに、render が描く
		if (element.hidden || grid.clientWidth === width) return;
		width = grid.clientWidth;
		for (const panel of visible) panel.resize();
	}).observe(grid);

	return {
		element,
		show: (data, isComplete) => {
			shown = data && {data, isComplete};
			render();
		},
	};
}
