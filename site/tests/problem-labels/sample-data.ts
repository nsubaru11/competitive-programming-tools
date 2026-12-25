import type {Label} from "../../apps/problem-labels/domain/label";
import type {Problem, Solution} from "../../apps/problem-labels/domain/problem";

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

/** name は「300 F」のように、回と記号を書く。 */
export function problemOf(name: string, {title = "Title", difficulty = null, solutions = []}: Partial<Pick<Problem, "title" | "difficulty" | "solutions">> = {}): Problem {
	const [round, letter] = name.split(" ") as [string, string];
	return {contest: `abc${round}`, id: `abc${round}_${letter.toLowerCase()}`, letter, title, difficulty, solutions};
}
