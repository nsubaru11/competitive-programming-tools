import {hintsOf} from "../domain/hint";
import type {LabelTree} from "../domain/label";
import {h} from "./dom";

export type LabelCardOptions = {
	readonly tree: LabelTree;
	/** 検索で選んだラベル。当てはまるラベルを目立たせる。 */
	readonly selected: readonly string[];
	/** 選んだラベルだけを入れ替えた条件の URL。 */
	readonly hrefOf: (labels: readonly string[]) => string;
};

/** 分野から1段ずつめくれるラベル。 */
export interface LabelCard {
	readonly element: HTMLElement;
	/** 最後までめくったか。 */
	readonly isOpen: boolean;
	/** 最後までめくる。 */
	open(): void;
}

/** 今見えているラベルを、検索の条件に加えるか、条件から外すリンク。 */
function searchLink(id: string, name: string, {tree, selected, hrefOf}: LabelCardOptions): HTMLAnchorElement | null {
	const link = (labels: readonly string[], mark: string, action: string): HTMLAnchorElement => h("a", {href: hrefOf(labels), title: action, "aria-label": `${name}を${action}`}, mark);
	if (selected.includes(id)) return link(selected.filter(other => other !== id), "×", "検索条件から外す");
	// 選んだラベルの先祖は、もう条件に含まれている。加えると、選んだラベルと入れ替わって条件が広がる
	if (selected.some(other => tree.lineageOf(other).has(id))) return null;
	return link(tree.add(selected, id), "＋", "検索条件に追加");
}

/** isOpen なら、はじめから最後までめくっておく。onTurn は、めくった後に呼ぶ。 */
export function createLabelCard(label: string, isOpen: boolean, options: LabelCardOptions, onTurn?: () => void): LabelCard {
	const {tree, selected} = options;
	const steps = hintsOf(label, selected, tree);
	const last = steps.length - 1;
	let step = isOpen ? last : 0;
	const draw = (): HTMLElement => {
		const id = steps[step]!;
		const {name} = tree.find(id)!;
		const title = tree.pathOf(id).join(" › ");
		const face = step === last ? h("span", {class: "face", title}, name) : h("button", {type: "button", class: "face", title}, name);
		if (step < last) face.addEventListener("click", () => turn(step + 1));
		const isSelected = selected.some(other => tree.lineageOf(id).has(other));
		return h("span", {class: `label-card${isSelected ? " selected" : ""}`}, face, searchLink(id, name, options));
	};
	let element = draw();
	const turn = (next: number): void => {
		step = next;
		const previous = element;
		const hadFocus = previous.contains(document.activeElement);
		element = draw();
		element.classList.add("turned");
		previous.replaceWith(element);
		// 続けてキーボードでめくれるようにする
		if (hadFocus) element.querySelector("button")?.focus();
		onTurn?.();
	};
	return {
		get element() {
			return element;
		},
		get isOpen() {
			return step === last;
		},
		open: () => {
			if (step < last) turn(last);
		},
	};
}
