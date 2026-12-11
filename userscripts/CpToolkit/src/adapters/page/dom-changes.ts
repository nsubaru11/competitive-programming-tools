/**
 * ページ全体の DOM の変化を、1つの監視でまとめて知らせる。
 * 読み込み直さずに画面を作り直すサイト(AOJ、Library Checker)では、画面の切り替わり、エディタの出現、
 * エディタの作り直しをそれぞれ待つ。エディタは入力のたびに DOM を書き換えるので、監視を重ねず、知らせるのは1フレームに1回にする。
 */
const listeners = new Set<() => void>();
let observer: MutationObserver | null = null;
let frame: number | null = null;

function notify(): void {
	frame = null;
	for (const listener of [...listeners]) {
		// 先の受け取り口が止めた受け取り口は呼ばない
		if (!listeners.has(listener)) continue;
		try {
			listener();
		} catch (error) {
			// 1つの失敗で、ほかの受け取り口を止めない
			queueMicrotask(() => {
				throw error;
			});
		}
	}
}

function stopObserving(): void {
	observer?.disconnect();
	observer = null;
	if (frame !== null) cancelAnimationFrame(frame);
	frame = null;
}

/** DOM が変わったら listener を呼ぶ。返す関数か signal で止める。受け取り口が無くなれば、監視もやめる。 */
export function watchDomChanges(listener: () => void, signal?: AbortSignal): () => void {
	if (signal?.aborted) return () => {};
	const wrapped = (): void => listener();
	listeners.add(wrapped);
	if (!observer) {
		observer = new MutationObserver(() => {
			frame ??= requestAnimationFrame(notify);
		});
		observer.observe(document.body, {childList: true, subtree: true});
	}
	const stop = (): void => {
		signal?.removeEventListener("abort", stop);
		listeners.delete(wrapped);
		if (listeners.size === 0) stopObserving();
	};
	signal?.addEventListener("abort", stop, {once: true});
	return stop;
}

/** 受け取り口と監視を捨てる。テストで、前のテストの監視を持ち越さないために使う。 */
export function clearDomChanges(): void {
	listeners.clear();
	stopObserving();
}
