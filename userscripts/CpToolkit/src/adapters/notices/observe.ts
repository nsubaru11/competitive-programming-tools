// サイトの通知の要素を見張って、読み取れたものの内容を渡し、置き換えるときは隠す。

import type {SubmissionResult} from "@application/submission/result-source";
import type {SiteNotice} from "@application/submission/site-notice";

/** 隠した通知。スタイルシートがある間は見えない。 */
const HIDDEN_ATTRIBUTE = "data-cp-replaced-notice";
/** 内容を渡した通知。隠さずに残したものにも付けて、二度は渡さない。 */
const TAKEN_ATTRIBUTE = "data-cp-taken-notice";
/** 詳しい結果を待つ時間。デスクトップ通知は詳しい結果を待って出すので、長くは待たない。 */
const DETAIL_TIMEOUT_MS = 8000;

/** 通知の内容だけの summary と、詳しい結果を組にする。詳しい結果が読めないか、時間がかかりすぎるときは summary を使う。 */
export function withFallback(detail: Promise<SubmissionResult | null>, summary: SubmissionResult): SiteNotice {
	return {
		summary,
		detail: new Promise((resolve) => {
			const timer = setTimeout(() => resolve(summary), DETAIL_TIMEOUT_MS);
			void detail.catch(() => null).then((result) => {
				clearTimeout(timer);
				resolve(result ?? summary);
			});
		}),
	};
}

/**
 * selector に当たる通知が足されたら read に渡す。結果が返った通知は found に渡し、replaces が真なら隠す。
 * 見張るのをやめて、隠した通知を戻す関数を返す。一度渡した通知は、見張り直しても渡し直さない。
 */
export function watchNotices(
	selector: string,
	read: (notice: Element) => SiteNotice | null,
	found: (notice: SiteNotice) => void,
	replaces: () => boolean,
): () => void {
	// 通知のライブラリは、表示の動きで style を書き換えるので、属性とスタイルシートで隠す
	const style = document.createElement("style");
	style.textContent = /* language=CSS format=false */ `[${HIDDEN_ATTRIBUTE}] { display: none !important; }`;
	document.head.append(style);
	const seen = new WeakSet<Element>();
	const take = (notice: Element): void => {
		if (seen.has(notice)) return;
		seen.add(notice);
		// 設定を変えて見張り直すと、前に渡した通知が残っている
		if (notice.hasAttribute(TAKEN_ATTRIBUTE)) return;
		const result = read(notice);
		if (!result) return;
		notice.setAttribute(TAKEN_ATTRIBUTE, "");
		if (replaces()) notice.setAttribute(HIDDEN_ATTRIBUTE, "");
		found(result);
	};
	const scan = (root: Element): void => {
		if (root.matches(selector)) take(root);
		root.querySelectorAll(selector).forEach(take);
	};
	const observer = new MutationObserver((records) => {
		for (const {addedNodes} of records) {
			for (const node of addedNodes) if (node instanceof Element) scan(node);
		}
	});
	observer.observe(document.body, {childList: true, subtree: true});
	scan(document.body);

	return () => {
		observer.disconnect();
		// 属性は残す。スタイルシートを外せば、隠した通知はまた見える
		style.remove();
	};
}
