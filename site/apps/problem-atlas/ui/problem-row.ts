import type {Problem, Solution, SolutionAuthor} from "../domain/problem";
import type {Entry} from "../domain/search";
import {siteOf, type Site} from "../domain/site";
import {difficultyLabel} from "./difficulty-mark";
import {forReader, h, siteLink} from "./dom";
import {createLabelTrail, labelName, type LabelOptions} from "./label-trail";
import {hashOf} from "./location";

export type RowOptions = LabelOptions & {
	/** 行を開かなくても、ラベルを見せるか。 */
	readonly isRevealed: boolean;
	readonly isSolved: (id: string) => boolean;
	/** AC の記録を読まないサイトの問題に、利用者が印を付けたか外したとき。 */
	readonly onReport: (id: string, isSolved: boolean) => void;
};

/** 問題の一覧の1行。 */
export interface ProblemRow {
	readonly element: HTMLElement;

	/** 行を開かなくても、ラベルを見せるかを切り替える。見せないほうに変えると、めくったラベルも伏せ直す。 */
	reveal(isRevealed: boolean): void;
}

const AUTHORS: Readonly<Record<SolutionAuthor, string>> = {ai: "AI による解法", author: "サイト作者の解法"};

/** 解法が書いてある解説へのリンク。解説に無い解法では、押すと開く説明。 */
function sourceOf(problem: Problem, {from, by, note}: Solution, {sourceName, sourceUrl}: Site): HTMLElement {
	if (by !== undefined && note !== undefined) return h("details", {class: "note"}, h("summary", {}, AUTHORS[by], forReader(problem.title)), h("p", {}, note));
	const links = from.map((source, i) => siteLink(sourceUrl(problem, source)!, from.length === 1 ? sourceName : `${sourceName} ${i + 1}`, problem.title));
	return h("p", {class: "source"}, ...links);
}

function solutionsOf(problem: Problem, site: Site, options: RowOptions): HTMLElement {
	const sourcesUrl = site.sourcesUrl(problem);
	const {solutions, title} = problem;
	const isMatched = ({labels}: Solution): boolean => options.selected.length > 0 && options.selected.every(id => labels.some(own => options.tree.lineageOf(own).has(id)));
	// 探しているラベルがそろう解法を、先に見せる
	const ordered = solutions.toSorted((a, b) => Number(isMatched(b)) - Number(isMatched(a)));
	const all = h("button", {type: "button", class: "open-all"}, "すべて表示", forReader(title));
	const update = (): void => {
		all.hidden = trails.flat().every(({isOpen}) => isOpen);
	};
	const trails = ordered.map(({labels}) => labels.map(id => createLabelTrail(id, title, options.isRevealed, options, update)));
	all.addEventListener("click", () => {
		const closed = trails.flat().filter(({isOpen}) => !isOpen);
		for (const trail of closed) trail.open();
		// 押したボタンは消えるので、見せた最初の名前に移る
		closed[0]?.focus();
	});
	update();
	return h("div", {class: "body"},
		h("ol", {class: "solutions"}, ...ordered.map((solution, i) => h("li", {}, h("p", {class: "labels"}, ...trails[i]!.map(({element}) => element)), sourceOf(problem, solution, site)))),
		all,
		h("p", {class: "links"}, siteLink(site.problemUrl(problem), "問題", title), sourcesUrl === undefined ? null : siteLink(sourcesUrl, site.sourcesName, title), h("a", {href: hashOf({similar: problem.id})}, "似た問題", forReader(title))));
}

/** AC した問題の印。記録を読まないサイトでは、自分で付けるチェックボックスにする。 */
function solvedMark({id, title}: Problem, {isSelfReported}: Site, {isSolved, onReport}: RowOptions): HTMLElement | null {
	if (!isSelfReported) return isSolved(id) ? h("span", {class: "solved"}, "AC") : null;
	const box = h("input", {type: "checkbox", "aria-label": `${title}を AC した`});
	box.checked = isSolved(id);
	box.addEventListener("change", () => onReport(id, box.checked));
	return h("label", {class: "solved"}, box, "AC");
}

/** 開くと、解法ごとのラベルを、続きを伏せて、分野から並べる。 */
export function createProblemRow({problem, places}: Entry, options: RowOptions): ProblemRow {
	const {title, difficulty, solutions} = problem;
	const site = siteOf(places[0]!.contest.series);
	const heading = [
		h("span", {class: "name"}, ...places.map(({contest, letter}) => h("span", {}, `${contest.name} `, h("b", {}, letter)))),
		h("span", {class: "title"}, difficulty === null ? null : difficultyLabel(difficulty), siteLink(site.problemUrl(problem), title)),
	];
	const marks = (hint: string | null): HTMLElement => h("span", {class: "marks"}, solvedMark(problem, site, options), h("span", {class: "hint"}, hint));
	if (solutions.length === 0) return {element: h("div", {class: "problem"}, h("div", {class: "heading"}, ...heading, marks("ラベルなし"))), reveal: () => {}};
	const all = [...new Set(solutions.flatMap(({labels}) => labels))];
	const summary = h("summary", {class: "heading"}, ...heading, marks(null));
	const element = h("details", {class: "problem"}, summary);
	let isRevealed = false;
	let body: HTMLElement | null = null;
	const reveal = (next: boolean): void => {
		if (next === isRevealed) return;
		isRevealed = next;
		if (isRevealed) summary.append(h("span", {class: "labels"}, ...all.map(id => labelName(id, options))));
		else summary.querySelector(".labels")!.remove();
		if (!body) return;
		const previous = body;
		body = solutionsOf(problem, site, {...options, isRevealed});
		previous.replaceWith(body);
	};
	reveal(options.isRevealed);
	// 中身は、開いたときに作る
	element.addEventListener("toggle", () => {
		body = solutionsOf(problem, site, {...options, isRevealed});
		element.append(body);
	}, {once: true});
	return {element, reveal};
}
