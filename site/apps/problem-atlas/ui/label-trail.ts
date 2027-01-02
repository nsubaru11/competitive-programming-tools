import {hintsOf} from "../domain/hint";
import type {LabelTree} from "../domain/label";
import {h} from "./dom";

export type LabelOptions = {
	readonly tree: LabelTree;
	/** 検索で選んだラベル。当てはまるラベルを目立たせる。 */
	readonly selected: readonly string[];
	/** 選んだラベルだけを入れ替えた条件の URL。 */
	readonly hrefOf: (labels: readonly string[]) => string;
};

/** 分野からラベルまでの道のり。続きは伏せておき、押すと1段ずつ現れる。 */
export interface LabelTrail {
	readonly element: HTMLElement;
	/** 最後まで見せたか。 */
	readonly isOpen: boolean;

	/** 最後まで見せる。 */
	open(): void;

	/** 続きを見るボタンか、無ければ、新しく見せた名前に移る。 */
	focus(): void;
}

/** ラベルの名前。押すと、検索の条件に加わる。 */
export function labelName(id: string, {tree, selected, hrefOf}: LabelOptions): HTMLElement {
	const {name} = tree.find(id)!;
	const style = selected.some(other => tree.lineageOf(id).has(other)) ? "selected" : null;
	// 選んだラベルとその先祖は、もう条件に含まれている。先祖を加えると、選んだラベルと入れ替わって条件が広がる
	if (selected.some(other => tree.lineageOf(other).has(id))) return h("span", {class: style}, name);
	return h("a", {href: hrefOf(tree.add(selected, id)), class: style, title: `${[...tree.pathOf(id), name].join(" › ")} を検索条件に追加`}, name);
}

/** isOpen なら、はじめから最後まで見せる。title は問題の題名。onTurn は、続きを見せた後に呼ぶ。 */
export function createLabelTrail(label: string, title: string, isOpen: boolean, options: LabelOptions, onTurn: () => void): LabelTrail {
	const steps = hintsOf(label, options.selected, options.tree);
	const last = steps.length - 1;
	const element = h("span", {class: "label-trail"});
	let step = isOpen ? last : 0;
	const draw = (previous: number): void => {
		const items = steps.map((id, i) => {
			if (i > step) {
				// 伏せた幅はどれも同じにし、長さから名前を推測できないようにする
				const cover = h("button", {type: "button"}, h("span", {class: "for-reader"}, `次のラベルを見る（${title}）`));
				cover.addEventListener("click", () => turn(step + 1));
				return cover;
			}
			const name = labelName(id, options);
			if (i > previous) {
				name.classList.add("turned");
				// リンクではない名前にも、めくった後に移れるようにする
				if (name.tabIndex < 0) name.tabIndex = -1;
			}
			return name;
		});
		element.replaceChildren(...items.flatMap((item, i) => i === 0 ? [item] : [h("span", {"aria-hidden": "true"}, "›"), item]));
	};
	const focus = (): void => (element.querySelector("button") ?? element.querySelector<HTMLElement>(".turned"))?.focus({preventScroll: true});
	const turn = (next: number): void => {
		const previous = step;
		const hadFocus = element.contains(document.activeElement);
		step = next;
		draw(previous);
		// 続けてキーボードでめくれるようにする
		if (hadFocus) focus();
		onTurn();
	};
	draw(step);
	return {
		element,
		get isOpen() {
			return step === last;
		},
		open: () => {
			if (step < last) turn(last);
		},
		focus,
	};
}
