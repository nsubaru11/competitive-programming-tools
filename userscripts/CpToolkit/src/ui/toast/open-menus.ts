/** 表示中の通知枠とメニューの重なりを知らせる。display: none との切り替えもサイズの変化で分かる。 */
export function watchMenuOverlap(list: HTMLElement, selector: string, setBehind: (behind: boolean) => void): () => void {
	const menus = document.querySelectorAll(selector);
	if (!menus.length) return () => undefined;

	const open = new Set<Element>();
	const update = (): void => {
		const a = list.getBoundingClientRect();
		for (const menu of open) {
			const b = menu.getBoundingClientRect();
			if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) {
				setBehind(true);
				return;
			}
		}
		setBehind(false);
	};

	const stopListening = (): void => {
		window.removeEventListener("scroll", update);
		window.removeEventListener("resize", update);
	};
	const observer = new ResizeObserver(entries => {
		const wasOpen = open.size > 0;
		for (const {target, contentRect} of entries) {
			if (target === list) continue;
			if (contentRect.width && contentRect.height) open.add(target);
			else open.delete(target);
		}
		if (!open.size) {
			if (wasOpen) stopListening();
			setBehind(false);
			return;
		}
		if (!wasOpen) {
			window.addEventListener("scroll", update);
			window.addEventListener("resize", update);
		}
		update();
	});
	for (const menu of menus) observer.observe(menu);
	observer.observe(list);
	return () => {
		observer.disconnect();
		stopListening();
	};
}
