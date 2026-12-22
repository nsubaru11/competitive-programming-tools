/** AtCoder の ID に使える文字だけでできているか。 */
export function isUserId(text: string): boolean {
	return /^\w+$/.test(text);
}
