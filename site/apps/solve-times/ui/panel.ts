import {taskLevelOf} from "@cp-tools/shared";
import type {Contest, Kind} from "../domain/contest";
import {formatTime, summarize, type Measure, type Point, type Summary} from "../domain/series";
import {createChart, type Chart} from "./chart";
import {h, setAttributes} from "./dom";
import {contestName, dateOf, letterName, MEASURE_NAMES} from "./format";
import {contestLink, createRecords} from "./records";

export type PanelContent = {
	/** 空にしない。 */
	readonly points: readonly Point[];
	readonly measure: Measure;
	/** 絞り込んだ後のコンテスト。 */
	readonly contests: readonly Contest[];
	/** 1つの問題だけを表示しているか。グラフを高くし、記録の一覧を開く。 */
	readonly isSingle: boolean;
};

/** 問題1つ分の表示。最速と平均、折れ線、記録の一覧をまとめる。 */
export interface Panel {
	readonly element: HTMLElement;

	/** 中身を入れ替えて描く。グラフの幅を測るので、ページに置いてから呼ぶ。 */
	update(content: PanelContent): void;

	/** 指定した回の値を読み出す。null なら最新の回にする。 */
	select(order: number | null): void;

	/** 幅が変わったときに、グラフを描き直す。 */
	resize(): void;
}

const MIN_WIDTH = 260;
const HEIGHT = 200;

/** 1つだけ表示するときの高さ。幅の半分にし、この範囲に収める。 */
const SINGLE_HEIGHT = {min: 260, max: 380};

function heightOf(width: number, isSingle: boolean): number {
	return isSingle ? Math.min(SINGLE_HEIGHT.max, Math.max(SINGLE_HEIGHT.min, width / 2)) : HEIGHT;
}

function statistics({best, average, count}: Summary, measure: Measure): readonly HTMLElement[] {
	const item = (name: Node | string, value: string, note: Node | null = null): HTMLElement => h("div", {}, h("dt", {}, name), h("dd", {}, h("strong", {}, value), note));
	return [
		item(h("span", {class: "best-name"}, "最速"), formatTime(best[measure], best.wrong), contestLink(best.contest)),
		item("平均", formatTime(average)),
		item("AC した回", `${count}回`),
	];
}

/** onSelect には、指した回の順番を渡す。グラフから離れたら null。 */
export function createPanel(kind: Kind, letter: string, onSelect: (order: number | null) => void): Panel {
	const name = letterName(kind, letter);
	const stats = h("dl");
	const readout = h("p", {class: "readout"});
	// 矢印キーで回を選べるように、グラフ全体をスライダーとして扱う。読み上げでは、選んだ回の値が読まれる
	const plot = h("div", {class: "plot", role: "slider", tabindex: 0});
	const records = createRecords(`${name} 問題`);
	const element = h("section", {class: "panel", "data-level": taskLevelOf(kind, letter), "aria-label": `${name} 問題`},
		h("header", {}, h("h2", {}, name), stats),
		readout,
		plot,
		records.element,
	);
	let content: PanelContent | null = null;
	let chart: Chart | null = null;
	let selected: number | null = null;

	/** 選んでいる回の値を書く。 */
	const showSelected = ({points, contests}: PanelContent): void => {
		const order = selected;
		const latest = points.at(-1)!;
		const contest = order === null ? latest.contest : contests[order]!;
		const point = order === null ? latest : points.find(candidate => candidate.order === order);
		const title = `${order === null ? "最新 " : ""}${contestName(contest)}`;
		const lap = point && formatTime(point.lap, point.wrong);
		const elapsed = point && formatTime(point.elapsed, point.wrong);
		readout.replaceChildren(
			h("span", {class: "contest"}, title, h("small", {}, dateOf(contest.start))),
			...(point ? [h("span", {}, "ラップ ", h("b", {}, lap!)), h("span", {}, "AC時刻 ", h("b", {}, elapsed!))] : ["AC なし"]),
		);
		setAttributes(plot, {
			"aria-valuemin": 0,
			"aria-valuemax": contests.length - 1,
			"aria-valuenow": order ?? latest.order,
			"aria-valuetext": point ? `${title}、ラップ ${lap}、AC時刻 ${elapsed}` : `${title}、AC なし`,
		});
	};
	const select = (order: number | null): void => {
		// 指を動かすたびに呼ばれるので、同じ回の間は書き直さない
		if (!content || order === selected) return;
		selected = order;
		chart?.select(order);
		showSelected(content);
	};
	const draw = (): void => {
		if (!content) return;
		const {points, measure, contests, isSingle} = content;
		const width = Math.max(MIN_WIDTH, Math.floor(plot.clientWidth));
		chart = createChart({points, summary: summarize(points, measure), measure, contests, width, height: heightOf(width, isSingle)});
		chart.select(selected);
		plot.replaceChildren(chart.element);
	};
	/** 矢印キーで、AC した回を1つずつ移る。何も選んでいなければ、表示している最新の回から移る。 */
	const move = (step: number): void => {
		if (!content) return;
		const {points} = content;
		const latest = points.at(-1)!;
		const current = selected ?? latest.order;
		// ほかのグラフで選んだ回に AC が無くても、押した向きでいちばん近い回に移る
		const next = step < 0 ? points.findLast(({order}) => order < current) ?? points[0]! : points.find(({order}) => order > current) ?? latest;
		onSelect(next.order);
	};

	const selectAt = ({clientX}: PointerEvent): void => {
		if (chart) onSelect(chart.orderAt(clientX));
	};
	plot.addEventListener("pointerdown", selectAt);
	plot.addEventListener("pointermove", selectAt);
	plot.addEventListener("pointerleave", ({pointerType}) => {
		// 指で触れたときは、離した後も読めるように選んだままにする
		if (pointerType === "mouse") onSelect(null);
	});
	plot.addEventListener("keydown", event => {
		if (event.key === "Escape") return onSelect(null);
		const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
		if (step === 0) return;
		event.preventDefault();
		move(step);
	});

	return {
		element,
		select,
		resize: draw,
		update: next => {
			const isSingleChanged = content?.isSingle !== next.isSingle;
			content = next;
			stats.replaceChildren(...statistics(summarize(next.points, next.measure), next.measure));
			setAttributes(plot, {"aria-label": `${name} 問題の${MEASURE_NAMES[next.measure]}の推移`});
			records.update(next.points, next.measure);
			if (isSingleChanged) records.element.open = next.isSingle;
			selected = null;
			showSelected(next);
			draw();
		},
	};
}
