import type {LabelTree} from "./label";

/**
 * ラベルを、分野から1段ずつ細かくしたヒントにする。step が 0 なら分野だけで、増やすとラベルそのものに近づく。
 * 選んだラベルの下にあるラベルは、そこまではもう分かっているので、選んだラベルから数える。
 */
export function hintOf(id: string, step: number, selected: readonly string[], tree: LabelTree): string {
	const isKnown = (parent: string): boolean => selected.some(other => tree.lineageOf(parent).has(other));
	const parentOf = (child: string): string | undefined => {
		const {parents} = tree.find(child)!;
		return parents.find(isKnown) ?? parents[0];
	};
	const path = [id];
	for (let parent = parentOf(id); parent !== undefined; parent = parentOf(parent)) path.unshift(parent);
	const start = Math.max(0, path.findLastIndex(label => selected.includes(label)));
	return path[Math.min(start + step, path.length - 1)]!;
}
