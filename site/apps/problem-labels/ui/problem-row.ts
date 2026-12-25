import {editorialsUrl, editorialUrl, problemUrl} from "../domain/atcoder";
import type {LabelTree} from "../domain/label";
import type {Problem, Solution} from "../domain/problem";
import type {Entry} from "../domain/search";
import {difficultyMark} from "./difficulty-mark";
import {h} from "./dom";
import {hashOf} from "./location";

export type RowOptions = {
	readonly tree: LabelTree;
	/** 検索で選んだラベル。当てはまるラベルを目立たせる。 */
	readonly selected: readonly string[];
	/** 行を開かなくても、ラベルを見せるか。 */
	readonly isRevealed: boolean;
};

/** ラベルの名前。押すと、そのラベルの問題を探す。 */
function labelLink(id: string, {tree, selected}: RowOptions): HTMLAnchorElement {
	const isSelected = selected.some(other => tree.lineageOf(id).has(other));
	return h("a", {href: hashOf({labels: [id]}), class: isSelected ? "selected" : null, title: tree.pathOf(id).join(" › ")}, tree.find(id)!.name);
}

/** 解法が書いてある解説へのリンク。 */
function sourceOf(problem: Problem, {from}: Solution): HTMLElement {
	const links = from.map((source, i) => h("a", {href: editorialUrl(problem, source)}, from.length === 1 ? "解説" : `解説 ${i + 1}`));
	return h("p", {class: "source"}, ...links.length === 0 ? ["解説に無い解法"] : links);
}

function solutionsOf(problem: Problem, options: RowOptions): HTMLElement {
	const {solutions} = problem;
	const isMatched = ({labels}: Solution): boolean => options.selected.length > 0 && options.selected.every(id => labels.some(own => options.tree.lineageOf(own).has(id)));
	// 探しているラベルがそろう解法を、先に見せる
	const ordered = solutions.toSorted((a, b) => Number(isMatched(b)) - Number(isMatched(a)));
	return h("div", {class: "body"},
		h("ol", {class: "solutions"}, ...ordered.map(solution => h("li", {}, h("p", {class: "labels"}, ...solution.labels.map(id => labelLink(id, options))), sourceOf(problem, solution)))),
		h("p", {class: "links"}, h("a", {href: problemUrl(problem)}, "問題"), h("a", {href: editorialsUrl(problem)}, "解説の一覧")));
}

/** 問題の一覧の1行。開くと、解法ごとのラベルを表示する。 */
export function problemRow({problem, places}: Entry, options: RowOptions): HTMLElement {
	const {title, difficulty, solutions} = problem;
	const heading = [
		h("span", {class: "name"}, ...places.map(({contest, letter}) => h("span", {}, `${contest.name} `, h("b", {}, letter)))),
		h("span", {class: "title"}, difficulty === null ? null : difficultyMark(difficulty), h("a", {href: problemUrl(problem)}, title)),
	];
	if (solutions.length === 0) return h("div", {class: "problem"}, h("div", {class: "heading"}, ...heading, h("span", {class: "hint"}, "ラベルなし")));
	const all = [...new Set(solutions.flatMap(({labels}) => labels))];
	const summary = h("summary", {class: "heading"}, ...heading, h("span", {class: "hint"}), options.isRevealed ? h("span", {class: "labels"}, ...all.map(id => labelLink(id, options))) : null);
	const row = h("details", {class: "problem"}, summary);
	// 中身は、開いたときに作る
	row.addEventListener("toggle", () => row.append(solutionsOf(problem, options)), {once: true});
	return row;
}
