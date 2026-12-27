import {ordersFor, STATES, type Conditions} from "../domain/conditions";
import {COLORS} from "../domain/difficulty";
import type {LabelTree} from "../domain/label";
import type {Scope} from "../domain/scope";

/** 条件ごとの、URL での名前。公開した URL が使えなくならないように、変えない。 */
const NAMES = {labels: "label", similar: "similar", text: "q", colors: "color", contests: "contest", letters: "letter", states: "state", first: "from", last: "to", order: "sort"} as const satisfies Record<keyof Conditions, string>;

/** 条件を、URL の # の後ろに書く形にする。# の後ろは、サーバーに送られない。条件が無ければ空にする。 */
export function hashOf(conditions: Partial<Conditions>): string {
	const {labels = [], similar = null, text = "", colors = [], contests = [], letters = [], states = [], first = null, last = null} = conditions;
	const usual = ordersFor({similar})[0]!.id;
	const {order = usual} = conditions;
	const values: readonly (readonly [string, readonly (string | number)[]])[] = [
		[NAMES.labels, labels],
		[NAMES.similar, similar === null ? [] : [similar]],
		[NAMES.text, text.trim() === "" ? [] : [text]],
		[NAMES.colors, colors],
		[NAMES.contests, contests],
		[NAMES.letters, letters],
		[NAMES.states, states],
		[NAMES.first, first === null ? [] : [first]],
		[NAMES.last, last === null ? [] : [last]],
		[NAMES.order, order === usual ? [] : [order]],
	];
	const parameters = new URLSearchParams(values.flatMap(([name, items]) => items.map(item => [name, String(item)])));
	return parameters.size === 0 ? "" : `#${parameters}`;
}

function numberOf(text: string | null): number | null {
	return text !== null && /^\d{1,5}$/.test(text) ? Number(text) : null;
}

/** URL の # の後ろから、条件を読む。無いラベルや色など、読めない値は捨てる。 */
export function conditionsFrom(hash: string, tree: LabelTree, scope: Scope): Conditions {
	const parameters = new URLSearchParams(hash.slice(1));
	const pick = <T extends {readonly id: string}>(choices: readonly T[], name: string): readonly T["id"][] => choices.filter(({id}) => parameters.getAll(name).includes(id)).map(({id}) => id);
	const target = parameters.get(NAMES.similar);
	const similar = target !== null && scope.labeled.has(target) ? target : null;
	const orders = ordersFor({similar});
	return {
		similar,
		labels: parameters.getAll(NAMES.labels).filter(id => tree.find(id)).reduce<readonly string[]>((selected, id) => tree.add(selected, id), []),
		text: parameters.get(NAMES.text) ?? "",
		colors: pick(COLORS, NAMES.colors),
		contests: pick(scope.series, NAMES.contests),
		letters: pick(scope.letters, NAMES.letters),
		states: pick(STATES, NAMES.states),
		first: numberOf(parameters.get(NAMES.first)),
		last: numberOf(parameters.get(NAMES.last)),
		order: pick(orders, NAMES.order)[0] ?? orders[0]!.id,
	};
}
