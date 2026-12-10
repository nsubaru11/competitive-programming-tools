// ページを読み込み直さずに画面が切り替わるサイト(AOJ、Library Checker)の監視。

/** read の値のどれかが変わるたびに listener を呼ぶ。問題の画面が無い間、read は空の配列を返す。 */
export function watchView(read: () => readonly unknown[], listener: () => void): void {
	let current: readonly unknown[] = [];
	const check = (): void => {
		const next = read();
		if (next.length === current.length && next.every((value, index) => value === current[index])) return;
		current = next;
		listener();
	};
	new MutationObserver(check).observe(document.body, {childList: true, subtree: true});
	check();
}

/** 選択欄の項目は開くたびに作られ、選んでもイベントが出ないので、項目のクリックで知る。 */
export function onOptionClick(selector: string, listener: () => void): void {
	document.addEventListener("click", (event) => {
		// 選んだ値が画面に反映されてから呼ぶ
		if (event.target instanceof Element && event.target.closest(selector)) setTimeout(listener);
	}, true);
}

/** エディタは問題ごとに作り直されるので、ページ全体で入力を受け取る。 */
export function onEditorInput(selector: string, listener: () => void): void {
	for (const type of ["input", "keyup", "paste", "cut"]) {
		document.addEventListener(type, (event) => {
			if (event.target instanceof Element && event.target.closest(selector)) listener();
		}, true);
	}
}
