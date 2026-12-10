// サイトの通知の要素を見張って、読み取れたものを隠す。

import type {SubmissionResult} from "@application/submission/result-source";

const HIDDEN_ATTRIBUTE = "data-cp-replaced-notice";
/** 詳しい結果を待つ時間。元の通知は隠しているので、長くは待たない。 */
const DETAIL_TIMEOUT_MS = 5000;

/** 詳しい結果を返す。読めないか、時間がかかりすぎるときは、通知の内容だけの fallback を返す。 */
export function withFallback(detail: Promise<SubmissionResult | null>, fallback: SubmissionResult): Promise<SubmissionResult> {
	return new Promise((resolve) => {
		const timer = setTimeout(() => resolve(fallback), DETAIL_TIMEOUT_MS);
		void detail.catch(() => null).then((result) => {
			clearTimeout(timer);
			resolve(result ?? fallback);
		});
	});
}

/**
 * selector に当たる通知が足されたら read に渡す。結果が返った通知は隠して found に渡し、null の通知は残す。
 * 見張るのをやめて、隠した通知を戻す関数を返す。一度隠した通知は、見張り直しても found に渡し直さない。
 */
export function watchNotices(
	selector: string,
	read: (notice: Element) => Promise<SubmissionResult> | null,
	found: (result: Promise<SubmissionResult>) => void,
): () => void {
	// 通知のライブラリは、表示の動きで style を書き換えるので、属性とスタイルシートで隠す
	const style = document.createElement("style");
	style.textContent = `[${HIDDEN_ATTRIBUTE}] { display: none !important; }`;
	document.head.append(style);
	const seen = new WeakSet<Element>();
	const take = (notice: Element): void => {
		if (seen.has(notice)) return;
		seen.add(notice);
		// 設定を変えて見張り直すと、前に隠した通知が残っている。隠し直すだけにする
		if (notice.hasAttribute(HIDDEN_ATTRIBUTE)) return;
		const result = read(notice);
		if (!result) return;
		notice.setAttribute(HIDDEN_ATTRIBUTE, "");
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
