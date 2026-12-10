/** isSubmit に当たる要素(提出ボタン)が押されたら listener を呼ぶ。監視をやめる関数を返す。 */
export function onSubmitClick(isSubmit: (clicked: Element) => boolean, listener: () => void): () => void {
	const handle = (event: Event): void => {
		if (event.target instanceof Element && isSubmit(event.target)) listener();
	};
	// サイトの処理が伝播を止めても受け取れるように、捕捉の段階で見る
	document.addEventListener("click", handle, true);
	return () => document.removeEventListener("click", handle, true);
}
