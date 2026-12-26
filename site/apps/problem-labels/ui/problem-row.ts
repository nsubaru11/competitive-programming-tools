import {hintsOf} from "../domain/hint";
import type {LabelTree} from "../domain/label";
import type {Problem, Solution} from "../domain/problem";
import type {Entry} from "../domain/search";
import {siteOf, type Site} from "../domain/site";
import {difficultyMark} from "./difficulty-mark";
import {h} from "./dom";
import {hashOf} from "./location";

export type RowOptions = {
	readonly tree: LabelTree;
	/** 検索で選んだラベル。当てはまるラベルを目立たせる。 */
	readonly selected: readonly string[];
	/** 行を開かなくても、ラベルを見せるか。 */
	readonly isRevealed: boolean;
	readonly isSolved: (id: string) => boolean;
	/** AC の記録を読まないサイトの問題に、利用者が印を付けたか外したとき。 */
	readonly onReport: (id: string, isSolved: boolean) => void;
};

/** ラベルの名前。押すと、そのラベルの問題を探す。 */
function labelLink(id: string, {tree, selected}: RowOptions): HTMLAnchorElement {
	const isSelected = selected.some(other => tree.lineageOf(id).has(other));
	return h("a", {href: hashOf({labels: [id]}), class: isSelected ? "selected" : null, title: tree.pathOf(id).join(" › ")}, tree.find(id)!.name);
}

/** 解法が書いてある解説へのリンク。 */
function sourceOf(problem: Problem, {from}: Solution, {sourceName, sourceUrl}: Site): HTMLElement {
	const links = from.map((source, i) => h("a", {href: sourceUrl(problem, source)!}, from.length === 1 ? sourceName : `${sourceName} ${i + 1}`));
	return h("p", {class: "source"}, ...links.length === 0 ? [`${sourceName}に無い解法`] : links);
}

/** 解法ごとの欄（places）に、ラベルを分野から1段ずつ見せるボタン。すべて見せたら隠す。 */
function hintButtons(solutions: readonly Solution[], places: readonly HTMLElement[], options: RowOptions): HTMLElement {
	const next = h("button", {type: "button"});
	const all = h("button", {type: "button"}, "すべて表示");
	const element = h("p", {class: "hints"}, next, all);
	const hints = solutions.map(({labels}) => labels.map(id => hintsOf(id, options.selected, options.tree)));
	const last = Math.max(...hints.flat().map(({length}) => length - 1));
	let step = options.isRevealed ? last : 0;
	let shown: readonly ReadonlySet<string>[] | null = null;
	const show = (): void => {
		const ids = hints.map(labels => new Set(labels.map(steps => steps[Math.min(step, steps.length - 1)]!)));
		for (const [i, place] of places.entries()) {
			place.replaceChildren(...[...ids[i]!].map(id => {
				const link = labelLink(id, options);
				// ボタンを押して新しく出たラベルを目立たせる
				link.classList.toggle("fresh", shown !== null && !shown[i]!.has(id));
				return link;
			}));
		}
		shown = ids;
		next.textContent = `次のヒント（残り${last - step}）`;
		element.hidden = step === last;
	};
	next.addEventListener("click", () => { step++; show(); });
	all.addEventListener("click", () => { step = last; show(); });
	show();
	return element;
}

function solutionsOf(problem: Problem, site: Site, options: RowOptions): HTMLElement {
	const sourcesUrl = site.sourcesUrl(problem);
	const {solutions} = problem;
	const isMatched = ({labels}: Solution): boolean => options.selected.length > 0 && options.selected.every(id => labels.some(own => options.tree.lineageOf(own).has(id)));
	// 探しているラベルがそろう解法を、先に見せる
	const ordered = solutions.toSorted((a, b) => Number(isMatched(b)) - Number(isMatched(a)));
	const labels = ordered.map(() => h("p", {class: "labels"}));
	return h("div", {class: "body"},
		h("ol", {class: "solutions"}, ...ordered.map((solution, i) => h("li", {}, labels[i]!, sourceOf(problem, solution, site)))),
		hintButtons(ordered, labels, options),
		h("p", {class: "links"}, h("a", {href: site.problemUrl(problem)}, "問題"), sourcesUrl === undefined ? null : h("a", {href: sourcesUrl}, site.sourcesName), h("a", {href: hashOf({similar: problem.id})}, "似た問題")));
}

/** AC した問題の印。記録を読まないサイトでは、自分で付けるチェックボックスにする。 */
function solvedMark({id, title}: Problem, {isSelfReported}: Site, {isSolved, onReport}: RowOptions): HTMLElement | null {
	if (!isSelfReported) return isSolved(id) ? h("span", {class: "solved"}, "AC") : null;
	const box = h("input", {type: "checkbox", "aria-label": `${title}を AC した`});
	box.checked = isSolved(id);
	box.addEventListener("change", () => onReport(id, box.checked));
	return h("label", {class: "solved"}, box, "AC");
}

/** 問題の一覧の1行。開くと、解法ごとのラベルを分野から順に表示する。 */
export function problemRow({problem, places}: Entry, options: RowOptions): HTMLElement {
	const {title, difficulty, solutions} = problem;
	const site = siteOf(places[0]!.contest.series);
	const heading = [
		h("span", {class: "name"}, ...places.map(({contest, letter}) => h("span", {}, `${contest.name} `, h("b", {}, letter)))),
		h("span", {class: "title"}, difficulty === null ? null : difficultyMark(difficulty), h("a", {href: site.problemUrl(problem)}, title)),
	];
	const marks = (hint: string | null): HTMLElement => h("span", {class: "marks"}, solvedMark(problem, site, options), h("span", {class: "hint"}, hint));
	if (solutions.length === 0) return h("div", {class: "problem"}, h("div", {class: "heading"}, ...heading, marks("ラベルなし")));
	const all = [...new Set(solutions.flatMap(({labels}) => labels))];
	const summary = h("summary", {class: "heading"}, ...heading, marks(null), options.isRevealed ? h("span", {class: "labels"}, ...all.map(id => labelLink(id, options))) : null);
	const row = h("details", {class: "problem"}, summary);
	// 中身は、開いたときに作る
	row.addEventListener("toggle", () => row.append(solutionsOf(problem, site, options)), {once: true});
	return row;
}
