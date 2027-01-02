import {STATES, type Conditions} from "../domain/conditions";
import {COLORS} from "../domain/difficulty";
import {roundRangeOf, type Scope} from "../domain/scope";
import {createChoices} from "./choices";
import {colorMark} from "./difficulty-mark";
import {h} from "./dom";

/** 問題を絞り込む条件のうち、ラベルのほかの欄。 */
export interface Filters {
	readonly element: HTMLElement;

	/** hasSolved は、AC の記録があるか。無ければ、AC したかどうかを選ぶ欄を出さない。 */
	update(conditions: Conditions, hasSolved: boolean): void;
}

/** 欄の中身が条件と同じなら、書き換えない。書き換えると、入力の途中の文字やカーソルの位置が変わるため。 */
function setValue(input: HTMLInputElement, value: string): void {
	if (input.value !== value) input.value = value;
}

/** onChange には、変わった条件だけを渡す。 */
export function createFilters(scope: Scope, onChange: (changes: Partial<Conditions>) => void): Filters {
	/** コンテストの種類が1つだけなら、その種類。選ぶ欄は出さず、名前を回の欄に書く。 */
	const only = scope.series.length === 1 ? scope.series[0]! : null;
	const text = h("input", {type: "search", class: "text", placeholder: '題名・回（空白か , 区切り、"A B" で1語）', "aria-label": "題名や回で探す"});
	text.addEventListener("input", () => onChange({text: text.value}));
	const colors = createChoices("難易度", COLORS.map(({id, name}) => ({value: id, content: [colorMark(id), name]})), selected => onChange({colors: selected}));
	const contests = createChoices("コンテスト", scope.series.map(({id, name}) => ({value: id, content: [name]})), selected => onChange({contests: selected}));
	const letters = createChoices("問題", scope.letters.map(({id, name}) => ({value: id, content: [name]})), selected => onChange({letters: selected}));
	const states = createChoices("AC", STATES.map(({id, name}) => ({value: id, content: [name]})), selected => onChange({states: selected}));
	states.element.classList.add("states");
	const roundInput = (label: string): HTMLInputElement => h("input", {type: "number", min: 1, max: roundRangeOf(scope, []).last, inputmode: "numeric", "aria-label": label});
	const first = roundInput("最初の回");
	const last = roundInput("最後の回");
	const valueOf = (input: HTMLInputElement): number | null => input.value === "" ? null : input.valueAsNumber;
	const changeRange = (): void => {
		const range = {first: valueOf(first), last: valueOf(last)};
		// 種類が1つの間も、URL に種類を書く。種類が増えた後に、同じ URL でほかの種類の回が混ざらないようにするため
		onChange(only ? {...range, contests: range.first === null && range.last === null ? [] : [only.id]} : range);
	};
	for (const input of [first, last]) input.addEventListener("input", changeRange);
	return {
		element: h("div", {class: "filters"},
			text,
			colors.element,
			only ? null : contests.element,
			letters.element,
			h("fieldset", {class: "choices rounds"}, h("legend", {}, "回"), h("div", {class: "range"}, only?.name ?? null, first, "〜", last)),
			states.element),
		update: (conditions, hasSolved) => {
			setValue(text, conditions.text);
			colors.update(conditions.colors);
			contests.update(conditions.contests);
			letters.update(conditions.letters);
			states.update(conditions.states);
			states.element.hidden = !hasSolved && conditions.states.length === 0;
			// 入力欄の例は、選んだ種類の回に合わせる。ICPC の回は年なので、ABC と大きく違う
			const range = roundRangeOf(scope, conditions.contests);
			first.placeholder = String(range.first);
			last.placeholder = String(range.last);
			setValue(first, String(conditions.first ?? ""));
			setValue(last, String(conditions.last ?? ""));
		},
	};
}
