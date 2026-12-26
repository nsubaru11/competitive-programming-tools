import type {Contest} from "../domain/contest";
import type {Measure, Point, Summary} from "../domain/series";
import {setAttributes, svg} from "./dom";
import {contestName, monthLabel} from "./format";
import {timeScale} from "./scale";

export type ChartOptions = {
	readonly points: readonly Point[];
	readonly summary: Summary;
	readonly measure: Measure;
	/** 絞り込んだ後のコンテスト。横軸はこの順番なので、どの問題のグラフでも同じ回は同じ位置になる。 */
	readonly contests: readonly Contest[];
	readonly width: number;
	readonly height: number;
};

export interface Chart {
	readonly element: SVGSVGElement;

	/** 指定した回に縦線を引く。null なら消す。 */
	select(order: number | null): void;

	/** 画面での横の位置に、いちばん近い点の回。 */
	orderAt(clientX: number): number;
}

const MARGIN = {top: 16, right: 14, bottom: 36, left: 44};

/** 横軸の文字1つに空ける幅。 */
const LABEL_WIDTH = 84;

/** 点の間隔がこれより狭いと、点を描いても線と重なって見分けられない。 */
const MIN_DOT_SPACING = 5;

/** 横軸に名前を書く回。両端を含めて、等しい間隔で選ぶ。 */
function labeledOrders(count: number, width: number): readonly number[] {
	if (count === 1) return [0];
	const labels = Math.min(count, Math.max(2, Math.floor(width / LABEL_WIDTH)));
	return Array.from({length: labels}, (_, i) => Math.round(i * (count - 1) / (labels - 1)));
}

/** 折れ線グラフを描く。大きさが変わったら、作り直す。 */
export function createChart({points, summary: {best}, measure, contests, width, height}: ChartOptions): Chart {
	const inner = {width: width - MARGIN.left - MARGIN.right, height: height - MARGIN.top - MARGIN.bottom};
	const bottom = MARGIN.top + inner.height;
	const spacing = inner.width / Math.max(1, contests.length - 1);
	const {max, ticks} = timeScale(points.map(point => point[measure]));
	const x = (order: number): number => MARGIN.left + (contests.length === 1 ? inner.width / 2 : order * spacing);
	const y = (seconds: number): number => MARGIN.top + (1 - Math.min(seconds, max) / max) * inner.height;
	const place = (point: Point): {cx: number; cy: number} => ({cx: x(point.order), cy: y(point[measure])});

	const timeAxis = ticks.map(({value, label}) => svg("g", {class: "tick"},
		svg("line", {x1: MARGIN.left, x2: width - MARGIN.right, y1: y(value), y2: y(value)}),
		svg("text", {x: MARGIN.left - 6, y: y(value), "text-anchor": "end", "dominant-baseline": "middle"}, label),
	));
	const contestAxis = labeledOrders(contests.length, inner.width).map((order, i, orders) => {
		const anchor = orders.length === 1 ? "middle" : i === 0 ? "start" : i === orders.length - 1 ? "end" : "middle";
		return svg("g", {class: "date", "text-anchor": anchor},
			svg("text", {x: x(order), y: bottom + 15}, contestName(contests[order]!)),
			svg("text", {x: x(order), y: bottom + 29}, monthLabel(contests[order]!.start)),
		);
	});
	const line = svg("polyline", {class: "line", "stroke-width": spacing < 3 ? 1.1 : 1.7, points: points.map(point => `${x(point.order).toFixed(1)},${y(point[measure]).toFixed(1)}`).join(" ")});
	const inRange = points.filter(point => point[measure] <= max);
	const dots = spacing < MIN_DOT_SPACING && points.length > 1 ? [] : inRange.map(point => svg("circle", {class: "dot", ...place(point), r: Math.min(3, spacing / 2.4)}));
	const beyond = points.filter(point => point[measure] > max).map(point => svg("path", {class: "beyond", d: `M${x(point.order)} ${MARGIN.top - 9}l4.5 7h-9z`}));
	const bestMark = svg("circle", {class: "best", ...place(best), r: 5});
	const guide = svg("line", {class: "guide", y1: MARGIN.top, y2: bottom, visibility: "hidden"});
	const focus = svg("circle", {class: "focus", r: 4.5, visibility: "hidden"});

	const byOrder = new Map(points.map(point => [point.order, point]));
	const element = svg("svg", {viewBox: `0 0 ${width} ${height}`, width, height}, ...timeAxis, ...contestAxis, guide, line, ...dots, ...beyond, bestMark, focus);
	return {
		element,
		select: order => {
			const point = order === null ? undefined : byOrder.get(order);
			setAttributes(guide, order === null ? {visibility: "hidden"} : {visibility: "visible", x1: x(order), x2: x(order)});
			setAttributes(focus, point ? {visibility: "visible", ...place(point)} : {visibility: "hidden"});
		},
		orderAt: clientX => {
			const box = element.getBoundingClientRect();
			const position = (clientX - box.left) * (width / box.width);
			const distance = (point: Point): number => Math.abs(x(point.order) - position);
			return points.reduce((a, b) => distance(b) < distance(a) ? b : a).order;
		},
	};
}
