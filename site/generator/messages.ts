/** 共通の枠に出す文言。言語を足すときは、ここに同じ項目を足す。 */
const MESSAGES = {
	ja: {
		skip: "本文へ移動",
		trail: "現在の位置",
		toc: "目次",
		// 英数字で終わる名前の後ろにだけ、空白を入れる
		pagesOf: (name: string) => /[!-~]$/.test(name) ? `${name} のページ` : `${name}のページ`,
		otherPages: "そのほか",
		source: "ソース",
		notFound: "ページが見つかりません",
		notFoundDetail: "URL が変わったか、入力が間違っている可能性があります。",
		backToTop: "トップページへ",
		fontLicense: "フォントのライセンス",
	},
};

export type Language = keyof typeof MESSAGES;
export type Messages = typeof MESSAGES[Language];

export const LANGUAGES = Object.keys(MESSAGES) as readonly Language[];

/** トップページと 404 のページの言語。 */
export const DEFAULT_LANGUAGE: Language = "ja";

export function messagesOf(language: Language): Messages {
	return MESSAGES[language];
}
