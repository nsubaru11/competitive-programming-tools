/** それぞれを確かめ、すべて読めたら true。1つが失敗しても、ほかは確かめる。 */
export async function readAll<T>(items: readonly T[], read: (item: T) => Promise<boolean>): Promise<boolean> {
	const checks = await Promise.allSettled(items.map((item) => read(item)));
	return checks.every((result) => result.status === "fulfilled" && result.value);
}
