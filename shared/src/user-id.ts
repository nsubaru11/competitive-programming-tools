// 利用者が入力した AtCoder の ID を確かめる処理と、使えなかったときの案内。

export const INVALID_USER = "AtCoder の ID ではありません。";

/** AtCoder Problems は、いない人にも空の一覧を返すので、提出がまだ無い人とは見分けられない。 */
export const NO_SUBMISSIONS = "提出が見つかりませんでした。ID を確かめてください。";

/** AtCoder の ID に使える文字だけでできているか。 */
export function isUserId(text: string): boolean {
	return /^\w+$/.test(text);
}
