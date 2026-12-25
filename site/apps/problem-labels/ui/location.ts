import {NO_CONDITIONS, ORDERS, type Conditions} from "../domain/conditions";
import {COLORS} from "../domain/difficulty";
import type {LabelTree} from "../domain/label";

/** 条件ごとの、URL での名前。公開した URL が使えなくならないように、変えない。 */
const NAMES = {labels: "label", text: "q", colors: "color", letters: "letter", first: "from", last: "to", order: "sort"} as const satisfies Record<keyof Conditions, string>;

/** 条件を、URL の # の後ろに書く形にする。# の後ろは、サーバーに送られない。条件が無ければ空にする。 */
export function hashOf(conditions: Partial<Conditions>): string {
	const {labels = [], text = "", colors = [], letters = [], first = null, last = null, order = NO_CONDITIONS.order} = conditions;
	const values: readonly (readonly [string, readonly (string | number)[]])[] = [
		[NAMES.labels, labels],
		[NAMES.text, text.trim() === "" ? [] : [text]],
		[NAMES.colors, colors],
		[NAMES.letters, letters],
		[NAMES.first, first === null ? [] : [first]],
		[NAMES.last, last === null ? [] : [last]],
		[NAMES.order, order === NO_CONDITIONS.order ? [] : [order]],
	];
	const parameters = new URLSearchParams(values.flatMap(([name, items]) => items.map(item => [name, String(item)])));
	return parameters.size === 0 ? "" : `#${parameters}`;
}

function numberOf(text: string | null): number | null {
	return text !== null && /^\d{1,5}$/.test(text) ? Number(text) : null;
}

/** URL の # の後ろから、条件を読む。無いラベルや色など、読めない値は捨てる。 */
export function conditionsFrom(hash: string, tree: LabelTree): Conditions {
	const parameters = new URLSearchParams(hash.slice(1));
	const pick = <T extends {readonly id: string}>(choices: readonly T[], name: string): readonly T["id"][] => choices.filter(({id}) => parameters.getAll(name).includes(id)).map(({id}) => id);
	return {
		labels: parameters.getAll(NAMES.labels).filter(id => tree.find(id)).reduce<readonly string[]>((selected, id) => tree.add(selected, id), []),
		text: parameters.get(NAMES.text) ?? "",
		colors: pick(COLORS, NAMES.colors),
		letters: parameters.getAll(NAMES.letters).filter(letter => /^[A-H]$/.test(letter)),
		first: numberOf(parameters.get(NAMES.first)),
		last: numberOf(parameters.get(NAMES.last)),
		order: pick(ORDERS, NAMES.order)[0] ?? NO_CONDITIONS.order,
	};
}
