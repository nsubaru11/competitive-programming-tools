import type {LabelTree} from "./label";

/**
 * ラベルを、分野から1段ずつ細かくしたヒントにする。先頭は分野で、最後はラベルそのもの。
 * 選んだラベルの下にあるラベルは、そこまではもう分かっているので、選んだラベルから数える。
 */
export function hintsOf(id: string, selected: readonly string[], tree: LabelTree): readonly string[] {
	const isKnown = (parent: string): boolean => selected.some(other => tree.lineageOf(parent).has(other));
	const parentOf = (child: string): string | undefined => {
		const {parents} = tree.find(child)!;
		return parents.find(isKnown) ?? parents[0];
	};
	const path = [id];
	for (let parent = parentOf(id); parent !== undefined; parent = parentOf(parent)) path.unshift(parent);
	return path.slice(Math.max(0, path.findLastIndex(label => selected.includes(label))));
}
