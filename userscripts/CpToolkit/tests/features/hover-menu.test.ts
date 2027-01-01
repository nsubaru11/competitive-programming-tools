import {afterEach, describe, expect, test} from "bun:test";
import {hoverMenu} from "@features/hover-menu/index";
import {createFakeServices} from "../support/fakes";

describe("hoverMenu", () => {
	let controller = new AbortController();

	afterEach(() => controller.abort());

	const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;
	const mouse = (target: HTMLElement, type: string) => target.dispatchEvent(new MouseEvent(type));
	/** マウスで押すと detail は 1、キーボードでは 0 になる。 */
	const press = (target: HTMLElement, detail: number) => {
		const event = new MouseEvent("click", {bubbles: true, cancelable: true, detail});
		target.dispatchEvent(event);
		return event;
	};

	/** サイトと同じく、document で受けたクリックで開閉する。 */
	async function start(): Promise<void> {
		controller = new AbortController();
		document.body.innerHTML = `
			<ul class="nav">
				<li id="menu"><a id="toggle" href="#" data-toggle="dropdown">提出結果</a><ul><li><a id="link" href="#mine">自分の提出</a></li></ul></li>
				<li id="editorial"><a id="page" href="#editorial">解説</a></li>
			</ul>
			<div class="j-dropdown_mypage"><button class="header-mypage_btn">user</button></div>`;
		document.addEventListener("click", event => {
			if ((event.target as Element).closest('[data-toggle="dropdown"]')) find("#menu").classList.toggle("open");
		}, {signal: controller.signal});
		find(".header-mypage_btn").addEventListener("click", ({currentTarget}) => (currentTarget as Element).classList.toggle("active"));
		await hoverMenu.run(undefined, createFakeServices());
	}

	test("重ねて開いたメニューは、マウスで押しても閉じず、離すと閉じる", async () => {
		await start();
		mouse(find("#menu"), "mouseenter");
		expect(press(find("#toggle"), 1).defaultPrevented).toBe(true);
		expect(find("#menu").classList.contains("open")).toBe(true);
		mouse(find("#menu"), "mouseleave");
		expect(find("#menu").classList.contains("open")).toBe(false);
	});

	test("キーボードでは、今までどおり開閉する", async () => {
		await start();
		press(find("#toggle"), 0);
		expect(find("#menu").classList.contains("open")).toBe(true);
		press(find("#toggle"), 0);
		expect(find("#menu").classList.contains("open")).toBe(false);
	});

	test("ページへ移る項目は止めない", async () => {
		await start();
		mouse(find("#menu"), "mouseenter");
		expect(press(find("#link"), 1).defaultPrevented).toBe(false);
		mouse(find("#editorial"), "mouseenter");
		expect(press(find("#page"), 1).defaultPrevented).toBe(false);
	});

	test("新しいヘッダーのユーザーメニューも、押しても閉じず、離すと閉じる", async () => {
		await start();
		const button = find(".header-mypage_btn");
		mouse(find(".j-dropdown_mypage"), "mouseenter");
		press(button, 1);
		expect(button.classList.contains("active")).toBe(true);
		mouse(find(".j-dropdown_mypage"), "mouseleave");
		expect(button.classList.contains("active")).toBe(false);
	});
});
