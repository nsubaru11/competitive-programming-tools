import type {Conditions} from "../domain/conditions";
import type {LabelTree} from "../domain/label";
import type {Scope} from "../domain/scope";
import {h} from "./dom";

/** 選んだラベルと、似た問題を探しているときのもとの問題。押すと外れる。 */
export interface Selection {
	readonly element: HTMLElement;
	update(conditions: Conditions): void;
}

function chip(name: string, title: string, onRemove: () => void): HTMLButtonElement {
	const button = h("button", {type: "button", "aria-label": `${name}を外す`, title}, name);
	button.addEventListener("click", onRemove);
	return button;
}

export function createSelection(tree: LabelTree, {labeled}: Scope, onRemove: (id: string) => void, onRemoveSimilar: () => void): Selection {
	const element = h("div", {class: "selection"});
	const similarChip = (id: string): HTMLButtonElement => {
		const {problem, places} = labeled.get(id)!;
		const {contest, letter} = places[0]!;
		return chip(`${contest.name} ${letter} に似た問題`, problem.title, onRemoveSimilar);
	};
	return {
		element,
		update: ({labels, similar}) => {
			element.hidden = labels.length === 0 && similar === null;
			element.replaceChildren(...similar === null ? [] : [similarChip(similar)], ...labels.map(id => chip(tree.find(id)!.name, tree.pathOf(id).join(" › "), () => onRemove(id))));
		},
	};
}
