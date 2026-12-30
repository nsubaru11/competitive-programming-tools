/**
 * ページの中の見出しなどへのリンクを、URL を変えずに開く。
 * ツールは # の後ろに条件を書くので、普通に開くと、条件が URL から消える。
 */
document.addEventListener("click", event => {
	if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
	const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
	if (!link || link.origin !== location.origin || link.pathname !== location.pathname || link.search !== location.search) return;
	// = を含むものは、ツールの条件
	if (link.hash === "" || link.hash.includes("=")) return;
	const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
	if (!target) return;
	event.preventDefault();
	// 次の Tab と読み上げを、移った先から始める
	if (target.tabIndex < 0) target.tabIndex = -1;
	target.focus({preventScroll: true});
	target.scrollIntoView();
});
