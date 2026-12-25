import type {Series} from "../../apps/problem-labels/domain/contest";
import type {Label} from "../../apps/problem-labels/domain/label";
import type {Problem, Solution} from "../../apps/problem-labels/domain/problem";

/** 回に番号が付く種類と、1回だけのコンテスト。 */
export const SERIES: readonly Series[] = [{id: "abc", name: "ABC"}, {id: "arc", name: "ARC"}, {id: "dp", name: "EDPC"}];
export const ABC_ONLY = SERIES.slice(0, 1);

const label = (id: string, name: string, parents: readonly string[], ...aliases: readonly string[]): Label => ({id, name, parents, aliases});

export const LABELS: readonly Label[] = [
	label("dp", "動的計画法", [], "DP"),
	label("graph-dp", "木とグラフの DP", ["dp"]),
	label("tree-dp", "木 DP", ["graph-dp", "tree"]),
	label("graph", "グラフ", []),
	label("tree", "木", ["graph"], "部分木"),
	label("lca", "最小共通祖先", ["tree"], "LCA"),
	label("union-find", "Union-Find", [], "DSU"),
];

export const solution = (labels: readonly string[], ...from: Solution["from"]): Solution => ({from, labels});

/** name は「abc300 F」のように、コンテストと記号を書く。ABC なら「300 F」でもよい。 */
export function problemOf(name: string, fields: Partial<Omit<Problem, "contest" | "letter">> = {}): Problem {
	const [place, letter] = name.split(" ") as [string, string];
	const contest = /^\d/.test(place) ? `abc${place}` : place;
	return {contest, id: `${contest}_${letter.toLowerCase()}`, letter, title: "Title", difficulty: null, solutions: [], ...fields};
}
