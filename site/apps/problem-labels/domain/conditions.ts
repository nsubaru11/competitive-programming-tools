import type {ColorId} from "./difficulty";

/** 選べる並べ方。 */
export const ORDERS = [
	{id: "new", name: "新しい順"},
	{id: "old", name: "古い順"},
	{id: "easy", name: "やさしい順"},
	{id: "hard", name: "難しい順"},
] as const;

export type OrderId = typeof ORDERS[number]["id"];

/** 検索の条件。空の一覧、空の文字列、null は、条件が無いことを表す。 */
export type Conditions = {
	/** すべて含むラベルの id。 */
	readonly labels: readonly string[];
	/** 題名と、回の名前から探す言葉。 */
	readonly text: string;
	/** 難易度の色。どれかに当てはまればよい。 */
	readonly colors: readonly ColorId[];
	/** コンテストの種類の id。どれかに当てはまればよい。 */
	readonly contests: readonly string[];
	/** 問題の記号（letterGroup の値）。どれかに当てはまればよい。 */
	readonly letters: readonly string[];
	/** 回の番号の範囲。両端を含む。 */
	readonly first: number | null;
	readonly last: number | null;
	readonly order: OrderId;
};

export const NO_CONDITIONS: Conditions = {labels: [], text: "", colors: [], contests: [], letters: [], first: null, last: null, order: "new"};

/** 問題を絞り込む条件が無いか。並べ方は見ない。 */
export function isEmpty({labels, text, colors, contests, letters, first, last}: Conditions): boolean {
	return [labels, colors, contests, letters].every(({length}) => length === 0) && text.trim() === "" && first === null && last === null;
}
