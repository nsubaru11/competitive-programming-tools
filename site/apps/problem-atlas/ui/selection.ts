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
	let shown: readonly string[] = [];
	const similarChip = (id: string): HTMLButtonElement => {
		const {problem, places} = labeled.get(id)!;
		const {contest, letter} = places[0]!;
		return chip(`${contest.name} ${letter} に似た問題`, problem.title, onRemoveSimilar);
	};
	return {
		element,
		update: ({labels, similar}) => {
			element.hidden = labels.length === 0 && similar === null;
			const chips = [
				...similar === null ? [] : [{key: `similar:${similar}`, button: similarChip(similar)}],
				...labels.map(id => ({key: id, button: chip(tree.find(id)!.name, tree.pathOf(id).join(" › "), () => onRemove(id))})),
			];
			// 条件が変わるたびに作り直すので、新しく選んだものだけを目立たせる
			for (const {key, button} of chips) button.classList.toggle("fresh", !shown.includes(key));
			shown = chips.map(({key}) => key);
			const focused = [...element.children].findIndex(child => child === document.activeElement);
			element.replaceChildren(...chips.map(({button}) => button));
			// 続けてキーボードで外せるように、外したラベルの場所に来たものへ移る
			if (focused >= 0) chips[Math.min(focused, chips.length - 1)]?.button.focus();
		},
	};
}
