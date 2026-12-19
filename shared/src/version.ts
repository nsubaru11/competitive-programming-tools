/** `1.2.3` の形のバージョンを数の並びにする。ほかの形は null。 */
export function parseVersion(text: string): number[] | null {
	return /^\d+(\.\d+)*$/.test(text) ? text.split(".").map(Number) : null;
}

/** left が right より新しければ正、古ければ負、同じなら 0。足りない桁は 0 として比べる。 */
export function compareVersionNumbers(left: readonly number[], right: readonly number[]): number {
	for (let index = 0; index < Math.max(left.length, right.length); index++) {
		const difference = (left[index] ?? 0) - (right[index] ?? 0);
		if (difference !== 0) return difference;
	}
	return 0;
}
