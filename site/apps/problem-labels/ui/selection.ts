import type {LabelTree} from "../domain/label";
import {h} from "./dom";

/** 選んだラベルの一覧。押すと外れる。 */
export interface Selection {
	readonly element: HTMLElement;
	update(selected: readonly string[]): void;
}

export function createSelection(tree: LabelTree, onRemove: (id: string) => void): Selection {
	const element = h("div", {class: "selection"});
	return {
		element,
		update: selected => {
			element.hidden = selected.length === 0;
			element.replaceChildren(...selected.map(id => {
				const {name} = tree.find(id)!;
				const button = h("button", {type: "button", "aria-label": `${name}を外す`, title: tree.pathOf(id).join(" › ")}, name);
				button.addEventListener("click", () => onRemove(id));
				return button;
			}));
		},
	};
}
