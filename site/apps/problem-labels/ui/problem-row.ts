import type {Problem, Solution} from "../domain/problem";
import type {Entry} from "../domain/search";
import {siteOf, type Site} from "../domain/site";
import {difficultyMark} from "./difficulty-mark";
import {h} from "./dom";
import {createLabelCard, type LabelCardOptions} from "./label-card";
import {hashOf} from "./location";

export type RowOptions = LabelCardOptions & {
	/** 行を開かなくても、ラベルを見せるか。 */
	readonly isRevealed: boolean;
	readonly isSolved: (id: string) => boolean;
	/** AC の記録を読まないサイトの問題に、利用者が印を付けたか外したとき。 */
	readonly onReport: (id: string, isSolved: boolean) => void;
};

/** 解法が書いてある解説へのリンク。 */
function sourceOf(problem: Problem, {from}: Solution, {sourceName, sourceUrl}: Site): HTMLElement {
	const links = from.map((source, i) => h("a", {href: sourceUrl(problem, source)!}, from.length === 1 ? sourceName : `${sourceName} ${i + 1}`));
	return h("p", {class: "source"}, ...links.length === 0 ? [`${sourceName}に無い解法`] : links);
}

function solutionsOf(problem: Problem, site: Site, options: RowOptions): HTMLElement {
	const sourcesUrl = site.sourcesUrl(problem);
	const {solutions} = problem;
	const isMatched = ({labels}: Solution): boolean => options.selected.length > 0 && options.selected.every(id => labels.some(own => options.tree.lineageOf(own).has(id)));
	// 探しているラベルがそろう解法を、先に見せる
	const ordered = solutions.toSorted((a, b) => Number(isMatched(b)) - Number(isMatched(a)));
	const all = h("button", {type: "button", class: "open-all"}, "すべて表示");
	const update = (): void => {
		all.hidden = cards.flat().every(({isOpen}) => isOpen);
	};
	const cards = ordered.map(({labels}) => labels.map(id => createLabelCard(id, options.isRevealed, options, update)));
	all.addEventListener("click", () => cards.flat().forEach(card => card.open()));
	update();
	return h("div", {class: "body"},
		h("ol", {class: "solutions"}, ...ordered.map((solution, i) => h("li", {}, h("p", {class: "labels"}, ...cards[i]!.map(({element}) => element)), sourceOf(problem, solution, site)))),
		all,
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

/** 問題の一覧の1行。開くと、解法ごとのラベルを、分野からめくれるように並べる。 */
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
	const summary = h("summary", {class: "heading"}, ...heading, marks(null), options.isRevealed ? h("span", {class: "labels"}, ...all.map(id => createLabelCard(id, true, options).element)) : null);
	const row = h("details", {class: "problem"}, summary);
	// 中身は、開いたときに作る
	row.addEventListener("toggle", () => row.append(solutionsOf(problem, site, options)), {once: true});
	return row;
}
