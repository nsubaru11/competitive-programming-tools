import {defineFeature} from "@application/feature/definition";

const OPEN_CLASS = "open";
const ACTIVE_CLASS = "active";

/** 重ねて開いたメニューを続けて押しても、サイトの処理で閉じないようにする。キーボードと `click()` の操作（detail が 0）は止めない。 */
function keepOpenOnPress(menu: Element, toggle: string, isOpen: () => boolean, signal: AbortSignal): void {
	menu.addEventListener("click", event => {
		if (!(event instanceof MouseEvent) || event.detail === 0 || !isOpen()) return;
		if (!(event.target instanceof Element) || !event.target.closest(toggle)) return;
		event.preventDefault();
		event.stopPropagation();
	}, {capture: true, signal});
}

export const hoverMenu = defineFeature({
	id: "hover-menu",
	title: "hoverMenu.title",
	description: "hoverMenu.description",
	category: "category.layout",
	defaultEnabled: true,
	routes: ["atcoder:page"],
	phase: "ready",
	options: {},
	live: true,
	start() {
		const controller = new AbortController();
		const {signal} = controller;
		for (const item of document.querySelectorAll(".nav > li:not(.pull-right)")) {
			item.addEventListener("mouseenter", () => item.classList.add(OPEN_CLASS), {signal});
			item.addEventListener("mouseleave", () => item.classList.remove(OPEN_CLASS), {signal});
			keepOpenOnPress(item, '[data-toggle="dropdown"]', () => item.classList.contains(OPEN_CLASS), signal);
		}
		// 新しいヘッダー（ホーム、コンテスト一覧、ユーザーページなど）のユーザーメニューは、
		// ボタンのクリックで開閉するので、重ねたときと離したときにそのクリックを起こす
		for (const wrapper of document.querySelectorAll(".j-dropdown_mypage")) {
			const button = wrapper.querySelector<HTMLElement>(".header-mypage_btn");
			if (!button) continue;
			wrapper.addEventListener("mouseenter", () => {
				if (!button.classList.contains(ACTIVE_CLASS)) button.click();
			}, {signal});
			wrapper.addEventListener("mouseleave", () => {
				if (button.classList.contains(ACTIVE_CLASS)) button.click();
			}, {signal});
			keepOpenOnPress(wrapper, ".header-mypage_btn", () => button.classList.contains(ACTIVE_CLASS), signal);
		}
		return () => controller.abort();
	},
});
