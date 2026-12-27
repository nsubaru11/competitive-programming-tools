import type {Entry} from "./search";

/** これより近くない問題は、似た問題に入れない。1が、同じラベルの解法を持つ問題を表す。 */
const NEAREST = 0.4;

/**
 * 似た問題と、その近さ（0より大きく1以下）。近さは、2つの解法に共通するラベルの重みを、どちらかにあるラベルの重みで割った値。
 * counts は、ラベルごとの問題の数。解法がいくつもある問題では、いちばん近い組で決める。ラベルの先祖も比べるので、同じ分野の近い技法も少し近くなる。
 */
export function similarTo(target: Entry, entries: readonly Entry[], counts: ReadonlyMap<string, number>): ReadonlyMap<Entry, number> {
	// 多くの問題に付くラベルは、同じでも似ているとは言えないので、軽くする
	const weightOf = (id: string): number => Math.log(entries.length / counts.get(id)!);
	const sum = (ids: Iterable<string>): number => [...ids].reduce((total, id) => total + weightOf(id), 0);
	const sums = new Map(target.solutions.map(own => [own, sum(own)]));
	const nearnessOf = (own: ReadonlySet<string>, other: ReadonlySet<string>): number => {
		const common = sum([...own].filter(id => other.has(id)));
		return common === 0 ? 0 : common / (sums.get(own)! + sum(other) - common);
	};
	const near = entries.filter(entry => entry !== target).map(entry => [entry, Math.max(0, ...target.solutions.flatMap(own => entry.solutions.map(other => nearnessOf(own, other))))] as const);
	return new Map(near.filter(([, nearness]) => nearness >= NEAREST));
}
