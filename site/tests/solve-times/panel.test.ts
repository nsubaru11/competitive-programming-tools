import {afterEach, beforeEach, expect, test} from "bun:test";
import {GlobalRegistrator} from "@happy-dom/global-registrator";
import type {Contest} from "../../apps/solve-times/domain/contest";
import type {Point} from "../../apps/solve-times/domain/series";
import {createPanel} from "../../apps/solve-times/ui/panel";

beforeEach(() => GlobalRegistrator.register());
afterEach(() => GlobalRegistrator.unregister());

const contests: readonly Contest[] = Array.from({length: 5}, (_, i) => ({id: `abc${300 + i}`, start: i * 604800, end: i * 604800 + 6000, rated: true}));
/** AC したのは、0、2、3 番目の回。 */
const points: readonly Point[] = [0, 2, 3].map(order => ({order, contest: contests[order]!, lap: 60, elapsed: 60, wrong: 0}));

/** selected を選んだ状態で key を押したときに選ばれる回。 */
function pressed(selected: number | null, key: string): number | null {
	let chosen: number | null = -1;
	const panel = createPanel("ABC", "A", order => {
		chosen = order;
	});
	document.body.replaceChildren(panel.element);
	panel.update({points, measure: "lap", contests, isSingle: false});
	panel.select(selected);
	panel.element.querySelector(".plot")!.dispatchEvent(new KeyboardEvent("keydown", {key}));
	return chosen;
}

test("何も選んでいなければ、矢印キーで最新の回から移る", () => {
	expect([pressed(null, "ArrowLeft"), pressed(null, "ArrowRight")]).toEqual([2, 3]);
});

test("選んだ回から、押した向きでいちばん近い AC した回に移り、端では止まる", () => {
	expect([pressed(3, "ArrowLeft"), pressed(2, "ArrowRight"), pressed(0, "ArrowLeft"), pressed(3, "ArrowRight")]).toEqual([2, 3, 0, 3]);
	// AC が無い回を、ほかのグラフで選んだとき
	expect([pressed(1, "ArrowLeft"), pressed(1, "ArrowRight"), pressed(4, "ArrowLeft"), pressed(4, "ArrowRight")]).toEqual([0, 2, 3, 3]);
});
