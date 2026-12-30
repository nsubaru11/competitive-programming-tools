import {afterEach, beforeEach, expect, test} from "bun:test";
import {GlobalRegistrator} from "@happy-dom/global-registrator";

let opened = 0;

beforeEach(async () => {
	GlobalRegistrator.register({url: "https://example.test/tools/#q=gcd"});
	Element.prototype.scrollIntoView = () => {};
	document.body.innerHTML = `<main id="main"></main><h2 id="外部との通信"></h2>
<a class="skip" href="#main">本文へ移動</a><a class="heading" href="/tools/#外部との通信">外部との通信</a>
<a class="condition" href="#q=lcm">lcm</a><a class="clear" href="#">条件を消す</a><a class="none" href="#none">無い見出し</a><a class="other" href="/other/#main">ほかのページ</a>`;
	await import(`../../generator/browser/in-page-links.ts?${++opened}`);
});
afterEach(() => GlobalRegistrator.unregister());

/** 押したときに、普通のリンクとして開かれるか。 */
function opens(selector: string, options: MouseEventInit = {}): boolean {
	const event = new MouseEvent("click", {bubbles: true, cancelable: true, ...options});
	// 開いてしまうと URL が変わるので、判定だけを見る
	let isOpened = false;
	window.addEventListener("click", last => {
		isOpened = !last.defaultPrevented;
		last.preventDefault();
	}, {once: true});
	document.querySelector(selector)!.dispatchEvent(event);
	return isOpened;
}

test("ページの中へのリンクは、条件の URL を変えずに、移った先から操作を続けられる", () => {
	expect(opens(".skip")).toBeFalse();
	expect(document.activeElement!.id).toBe("main");
	expect(opens(".heading")).toBeFalse();
	expect(document.activeElement!.id).toBe("外部との通信");
	expect(location.hash).toBe("#q=gcd");
});

test("条件のリンク、ほかのページ、無い見出し、新しいタブで開く操作には手を出さない", () => {
	expect([".condition", ".clear", ".none", ".other"].map(selector => opens(selector))).toEqual([true, true, true, true]);
	expect(opens(".skip", {ctrlKey: true})).toBeTrue();
});
