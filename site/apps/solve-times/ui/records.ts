import type {Contest} from "../domain/contest";
import {formatTime, type Measure, type Point} from "../domain/series";
import {h} from "./dom";
import {contestName, contestUrl, dateOf} from "./format";

type SortOrder = "newest" | "fastest";

const COLUMNS = ["コンテスト", "日付", "ラップ", "AC時刻"];

/** 速い順の名前。AC時刻は長さではなく時刻なので、言い方を変える。 */
const FASTEST: Readonly<Record<Measure, string>> = {lap: "ラップの速い順", elapsed: "AC時刻の早い順"};

/** 問題1つ分の、記録の一覧。 */
export interface Records {
	readonly element: HTMLDetailsElement;

	update(points: readonly Point[], measure: Measure): void;
}

export function contestLink(contest: Contest): HTMLAnchorElement {
	return h("a", {href: contestUrl(contest), target: "_blank", rel: "noopener"}, contestName(contest));
}

/** target は、読み上げに添える対象。 */
export function createRecords(target: string): Records {
	let points: readonly Point[] = [];
	let measure: Measure = "lap";
	const fastest = h("option", {value: "fastest" satisfies SortOrder});
	const sort = h("select", {"aria-label": `並び順（${target}）`}, h("option", {value: "newest" satisfies SortOrder}, "新しい順"), fastest);
	const body = h("tbody");
	const element = h("details", {class: "records"},
		h("summary", {}, "記録の一覧", h("span", {class: "for-reader"}, `（${target}）`)),
		sort,
		h("div", {class: "rows"}, h("table", {},
			h("thead", {}, h("tr", {}, ...COLUMNS.map(name => h("th", {scope: "col"}, name)))),
			body,
		)),
	);
	/** 行が多いので、開いているときだけ作る。 */
	const render = (): void => {
		if (!element.open) return;
		// 同じ時間なら、最速の回と同じように、新しいほうを先にする
		const sorted = sort.value === "newest" ? points.toReversed() : points.toSorted((a, b) => a[measure] - b[measure] || b.order - a.order);
		body.replaceChildren(...sorted.map(({contest, lap, elapsed, wrong}) => h("tr", {},
			h("th", {scope: "row"}, contestLink(contest)),
			h("td", {}, dateOf(contest.start)),
			h("td", {}, formatTime(lap, wrong)),
			h("td", {}, formatTime(elapsed, wrong)),
		)));
	};
	sort.addEventListener("change", render);
	element.addEventListener("toggle", render);
	return {
		element,
		update: (nextPoints, nextMeasure) => {
			points = nextPoints;
			measure = nextMeasure;
			fastest.textContent = FASTEST[measure];
			render();
		},
	};
}
