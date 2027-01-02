import {isEmpty, ordersFor, type Conditions, type OrderId} from "../domain/conditions";
import {h} from "./dom";

/** 件数、条件を消すリンク、並べ方、ラベルをすべて表示する切り替えを、結果の上に並べる。 */
export interface StatusBar {
	readonly element: HTMLElement;
	/** 件数の知らせ。結果のすぐ上にある。 */
	readonly status: HTMLElement;
	/** 行を開かなくても、ラベルを見せるか。 */
	readonly isRevealed: boolean;

	/** count は、見つかった問題の数。 */
	update(conditions: Conditions, count: number): void;
}

export function createStatusBar(onOrder: (order: OrderId) => void, onReveal: () => void): StatusBar {
	const status = h("p", {class: "status", role: "status", tabindex: -1});
	const clear = h("a", {href: "#"}, "条件を消す");
	const order = h("select", {"aria-label": "並べ方"});
	order.addEventListener("change", () => onOrder(order.value as OrderId));
	const reveal = h("input", {type: "checkbox"});
	reveal.addEventListener("change", onReveal);
	return {
		element: h("div", {class: "status-bar"}, status, clear, h("div", {class: "view"}, h("label", {class: "reveal"}, reveal, "ラベルを表示"), order)),
		status,
		get isRevealed() {
			return reveal.checked;
		},
		update: (conditions, count) => {
			status.textContent = count === 0 ? "当てはまる問題がありません。" : `${count.toLocaleString()}問`;
			clear.hidden = isEmpty(conditions);
			order.replaceChildren(...ordersFor(conditions).map(({id, name}) => h("option", {value: id}, name)));
			order.value = conditions.order;
		},
	};
}
