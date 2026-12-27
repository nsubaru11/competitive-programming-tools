/** AtCoder の色。やさしいほうから並べる。 */
export const COLORS = [
	{id: "gray", name: "灰"},
	{id: "brown", name: "茶"},
	{id: "green", name: "緑"},
	{id: "cyan", name: "水"},
	{id: "blue", name: "青"},
	{id: "yellow", name: "黄"},
	{id: "orange", name: "橙"},
	{id: "red", name: "赤"},
] as const;

export type Color = typeof COLORS[number];
export type ColorId = Color["id"];

/** 難易度がこの幅だけ上がるごとに、次の色になる。 */
const BAND = 400;

export function colorOf(difficulty: number): Color {
	return COLORS[Math.min(Math.floor(difficulty / BAND), COLORS.length - 1)]!;
}

/** 色の中での高さ。0 から 1 までで、大きいほど次の色に近い。 */
export function heightInColor(difficulty: number): number {
	return Math.min(difficulty / BAND - COLORS.indexOf(colorOf(difficulty)), 1);
}
