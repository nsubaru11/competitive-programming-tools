import type {ColorId} from "./difficulty";

/** 並べ方。near は、似た問題を探しているときだけ選べる。 */
const ORDERS = [
	{id: "near", name: "近い順"},
	{id: "new", name: "新しい順"},
	{id: "old", name: "古い順"},
	{id: "easy", name: "やさしい順"},
	{id: "hard", name: "難しい順"},
] as const;

export type OrderId = typeof ORDERS[number]["id"];

/** AC したかどうかの選択肢。 */
export const STATES = [
	{id: "unsolved", name: "未 AC"},
	{id: "solved", name: "AC 済み"},
] as const;

export type StateId = typeof STATES[number]["id"];

/** 検索の条件。空の一覧、空の文字列、null は、条件が無いことを表す。 */
export type Conditions = {
	/** すべて含むラベルの id。 */
	readonly labels: readonly string[];
	/** この ID の問題に似た問題を探す。 */
	readonly similar: string | null;
	/** 題名と、回の名前から探す言葉。 */
	readonly text: string;
	/** 難易度の色。どれかに当てはまればよい。 */
	readonly colors: readonly ColorId[];
	/** コンテストの種類の id。どれかに当てはまればよい。 */
	readonly contests: readonly string[];
	/** 問題の記号（letterGroup の値）。どれかに当てはまればよい。 */
	readonly letters: readonly string[];
	/** AC したかどうか。どれかに当てはまればよい。 */
	readonly states: readonly StateId[];
	/** 回の番号の範囲。両端を含む。 */
	readonly first: number | null;
	readonly last: number | null;
	readonly order: OrderId;
};

export const NO_CONDITIONS: Conditions = {labels: [], similar: null, text: "", colors: [], contests: [], letters: [], states: [], first: null, last: null, order: "new"};

/** 問題を絞り込む条件が無いか。並べ方は見ない。 */
export function isEmpty({labels, similar, text, colors, contests, letters, states, first, last}: Conditions): boolean {
	return [labels, colors, contests, letters, states].every(({length}) => length === 0) && similar === null && text.trim() === "" && first === null && last === null;
}

/** 今の条件で選べる並べ方。先頭は、選んでいないときの並べ方。 */
export function ordersFor({similar}: Pick<Conditions, "similar">): readonly typeof ORDERS[number][] {
	return ORDERS.filter(({id}) => id !== "near" || similar !== null);
}

/** 似た問題を探すのをやめる。ほかの条件は残す。 */
export function withoutSimilar({order}: Conditions): Pick<Conditions, "similar" | "order"> {
	return {similar: null, order: order === "near" ? NO_CONDITIONS.order : order};
}
