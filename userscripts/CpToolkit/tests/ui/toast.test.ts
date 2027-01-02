import {beforeEach, describe, expect, mock, test} from "bun:test";
import {judges} from "@catalog/judges";
import {readToastSettings} from "@domain/settings/toast-place";
import {configureToasts, holdToastsWhile, showToast, type Toast, type ToastPlace} from "@ui/toast/toast";
import {wait} from "../support/dom";

function toasts(): HTMLElement[] {
	return [...document.body.children].flatMap(host => [...host.shadowRoot?.querySelectorAll<HTMLElement>(".toast") ?? []]);
}

function toastRegion(): HTMLElement | null {
	for (const host of document.body.children) {
		const region = host.shadowRoot?.querySelector<HTMLElement>(".toasts");
		if (region) return region;
	}
	return null;
}

/** 通知の領域の位置と、その中の通知の題名。 */
function placed(): string[] {
	return [...document.body.children].flatMap(host => [...host.shadowRoot?.querySelectorAll(".toast-title") ?? []]
		.map(title => `${(host as HTMLElement).dataset.position} ${title.textContent}`));
}

/** 題名のリンクが押された回数を数える。テストでは、リンク先を開かせない。 */
function countOpened(toast: HTMLElement): () => number {
	let count = 0;
	toast.querySelector("a")!.addEventListener("click", event => {
		event.preventDefault();
		count++;
	});
	return () => count;
}

const base: Toast = {title: "AC: A - Problem", detail: "12 ms", tone: "success", duration: "normal", place: "inherit"};
let defaultPlace: ToastPlace = "top-left";

beforeEach(() => {
	defaultPlace = "top-left";
	configureToasts({region: "CP Toolkit", close: () => "閉じる", settings: () => readToastSettings({place: defaultPlace})});
});

describe("通知", () => {
	test("領域に名前を付け、通知の種類に合わせて読み上げ方を決める", () => {
		showToast(base);
		showToast({...base, title: "WA: B - Problem", tone: "warning"});
		const [success, warning] = toasts();
		expect(toastRegion()?.getAttribute("role")).toBe("region");
		expect(toastRegion()?.getAttribute("aria-label")).toBe("CP Toolkit");
		expect(success!.getAttribute("role")).toBe("status");
		expect(warning!.getAttribute("role")).toBe("alert");
	});

	test("お知らせは、割り込ませずに読み上げる", () => {
		showToast({...base, tone: "info"});
		showToast({...base, tone: "info", urgent: true});
		expect(toasts().map(toast => toast.getAttribute("role"))).toEqual(["status", "alert"]);
	});

	test("通常の通知はアイコンを飾りとして添え、判定の通知は文字と配置を持つ", () => {
		showToast({...base, tone: "warning"});
		showToast({...base, title: "A - Problem", verdict: {status: "AC", design: "band"}});
		const [plain, verdict] = toasts();
		expect(plain!.querySelector(".toast-mark")?.textContent).toBe("!");
		expect(plain!.querySelector(".toast-mark")?.getAttribute("aria-hidden")).toBe("true");
		expect(plain!.dataset.design).toBeUndefined();
		expect(verdict!.querySelector(".toast-mark")?.textContent).toBe("AC");
		expect(verdict!.querySelector(".toast-mark")?.hasAttribute("aria-hidden")).toBe(false);
		expect(verdict!.dataset.design).toBe("band");
	});

	test("出した通知は、表示を待っている間も表示した後も書き換えられる", () => {
		const release = holdToastsWhile(() => true);
		const waiting = showToast({...base, title: "waiting"});
		waiting.update({title: "rewritten", detail: "15 ms", href: "https://example.invalid/submissions/1"});
		expect(toasts()).toHaveLength(0);
		release();
		const shown = showToast({...base, title: "shown", verdict: {status: "AC", design: "tile"}});
		shown.update({title: "A - Problem", detail: "2 KB"});
		const [first, second] = toasts();
		expect(first?.querySelector(".toast-title a")?.textContent).toBe("rewritten");
		expect(first?.querySelector(".toast-detail")?.textContent).toBe("15 ms");
		expect(second?.querySelector(".toast-title")?.textContent).toBe("A - Problem");
		expect(second?.querySelector<HTMLElement>(".toast-title")?.title).toBe("A - Problem");
		expect(showToast({...base, place: "off"}).update).toBeFunction();
	});

	test("閉じるボタンと、通知のクリックで消える", () => {
		showToast(base);
		showToast({...base, title: "second"});
		const [first, second] = toasts();
		const button = first!.querySelector<HTMLButtonElement>("button.toast-close");
		expect(button?.getAttribute("aria-label")).toBe("閉じる");
		button!.click();
		expect(toasts()).toEqual([second!]);
		second!.click();
		expect(toasts()).toEqual([]);
	});

	test("指定がなければ全体の設定の位置に出し、指定があればその位置に出す", () => {
		showToast({...base, title: "inherit"});
		defaultPlace = "bottom-right";
		showToast({...base, title: "later"});
		showToast({...base, title: "own", place: "top-right"});
		expect(placed().sort()).toEqual(["bottom-right later", "top-left inherit", "top-right own"]);
	});

	test("保存済みの位置だけがある場合は標準のサイズを使い、設定を変えると次の通知に反映する", () => {
		let stored: unknown = {place: "bottom-right"};
		configureToasts({region: "CP Toolkit", close: () => "閉じる", settings: () => readToastSettings(stored)});
		showToast(base);
		const sizes = () => [...document.body.querySelector('[data-position="bottom-right"]')!.shadowRoot!.querySelectorAll<HTMLElement>(".toast")]
			.map(toast => toast.dataset.size);
		expect(sizes()).toEqual(["normal"]);
		stored = {place: "bottom-right", size: "large"};
		showToast(base);
		showToast({...base, size: "small"});
		showToast({...base, size: "inherit"});
		expect(sizes()).toEqual(["normal", "large", "small", "large"]);
	});

	test("表示しない指定は出さない。全体が表示しないでも、位置の指定があれば出す", () => {
		showToast({...base, title: "own off", place: "off"});
		defaultPlace = "off";
		showToast({...base, title: "all off"});
		showToast({...base, title: "own on", place: "bottom-left"});
		expect(placed()).toEqual(["bottom-left own on"]);
	});

	test("中ボタンのクリックで消し、リンクは開かず、自動スクロールも始めない", () => {
		showToast({...base, href: "https://example.invalid/submissions/1"});
		const link = toasts()[0]!.querySelector("a")!;
		const down = new MouseEvent("mousedown", {button: 1, bubbles: true, cancelable: true});
		link.dispatchEvent(down);
		expect(down.defaultPrevented).toBe(true);
		const right = new MouseEvent("auxclick", {button: 2, bubbles: true, cancelable: true});
		link.dispatchEvent(right);
		expect(toasts().length).toBe(1);
		const middle = new MouseEvent("auxclick", {button: 1, bubbles: true, cancelable: true});
		link.dispatchEvent(middle);
		expect(middle.defaultPrevented).toBe(true);
		expect(toasts()).toEqual([]);
	});

	test("表示の長さは、通常が設定の秒数、長い通知がその2倍、確認の一言が2秒", () => {
		configureToasts({region: "CP Toolkit", close: () => "閉じる", settings: () => readToastSettings({durationSeconds: 7})});
		const delays: number[] = [];
		const original = globalThis.setTimeout;
		globalThis.setTimeout = ((handler: TimerHandler, delay?: number, ...args: unknown[]) => {
			delays.push(delay ?? 0);
			return original(handler, delay, ...args);
		}) as typeof setTimeout;
		try {
			for (const duration of ["normal", "long", "brief"] as const) showToast({...base, duration});
		} finally {
			globalThis.setTimeout = original;
		}
		expect(delays).toEqual([7000, 14000, 2000]);
	});

	test("時間が経つと消える。カーソルやフォーカスがある間は消えない", async () => {
		configureToasts({region: "CP Toolkit", close: () => "閉じる", settings: () => ({...readToastSettings(undefined), durationSeconds: 0.04})});
		showToast({...base});
		const [toast] = toasts();
		toast!.dispatchEvent(new Event("pointerenter"));
		toast!.dispatchEvent(new Event("focusin"));
		await wait(90);
		expect(toasts().length).toBe(1);
		toast!.dispatchEvent(new Event("pointerleave"));
		await wait(90);
		// フォーカスが残っている間は、まだ消さない
		expect(toasts().length).toBe(1);
		toast!.dispatchEvent(new Event("focusout"));
		await wait(90);
		expect(toasts().length).toBe(0);
	});

	test("リンクのある通知は、題名を新しいタブで開くリンクにする", () => {
		showToast({...base, href: "https://example.invalid/submissions/1"});
		const link = toasts()[0]!.querySelector<HTMLAnchorElement>("a");
		expect(link?.href).toBe("https://example.invalid/submissions/1");
		expect(link?.target).toBe("_blank");
		expect(link?.rel).toBe("noopener");
	});

	test.each([".toast-title", ".toast-detail", ".toast-mark", ".toast"])("リンクのある通知は、%s を押してもリンクを1回だけ開いて消える", selector => {
		showToast({...base, href: "https://example.invalid/submissions/1"});
		const toast = toasts()[0]!;
		const opened = countOpened(toast);
		(toast.matches(selector) ? toast : toast.querySelector<HTMLElement>(selector)!).click();
		expect(opened()).toBe(1);
		expect(toasts()).toEqual([]);
	});

	test("リンクのある通知でも、題名のリンクは1回だけ開き、閉じるボタンと詳しい内容では開かない", () => {
		const linked = {...base, href: "https://example.invalid/submissions/1", more: {label: "詳細", text: "ERROR"}};
		showToast(linked);
		const first = toasts()[0]!;
		const firstOpened = countOpened(first);
		first.querySelector("summary")!.click();
		expect(toasts()).toEqual([first]);
		first.querySelector<HTMLButtonElement>(".toast-close")!.click();
		expect(firstOpened()).toBe(0);
		expect(toasts()).toEqual([]);

		showToast(linked);
		const second = toasts()[0]!;
		const secondOpened = countOpened(second);
		second.querySelector("a")!.click();
		expect(secondOpened()).toBe(1);
		expect(toasts()).toEqual([]);
	});

	test("詳しい内容は閉じた状態で添え、開閉のクリックでは消えない", () => {
		showToast({...base, more: {label: "javac の診断", text: "ERROR 1:1 compiler.err.doesnt.exist"}});
		const more = toasts()[0]!.querySelector<HTMLDetailsElement>("details.toast-more");
		expect(more?.open).toBe(false);
		expect(more?.querySelector("summary")?.textContent).toBe("javac の診断");
		expect(more?.querySelector("pre")?.textContent).toBe("ERROR 1:1 compiler.err.doesnt.exist");
		more!.querySelector("summary")!.click();
		expect(toasts().length).toBe(1);
	});

	test.each([true, false])("開いたメニューと通知枠が重なるときだけ背面に回す（Popover API: %s）", popover => {
		const proto = HTMLElement.prototype as {showPopover?: (() => void) | undefined; hidePopover?: (() => void) | undefined};
		const original = {show: proto.showPopover, hide: proto.hidePopover, observer: globalThis.ResizeObserver};
		const observed = new Set<Element>();
		let resize: (target: Element, height: number) => void;
		// テストの DOM はレイアウトしないので、表示・非表示や内容の変更によるサイズの変化を知らせる。
		globalThis.ResizeObserver = class implements ResizeObserver {
			constructor(callback: ResizeObserverCallback) {
				resize = (target, height) => callback([{target, contentRect: new DOMRect(0, 0, 200, height)} as ResizeObserverEntry], this);
			}

			observe(target: Element) { observed.add(target); }

			unobserve(target: Element) { observed.delete(target); }

			disconnect() { observed.clear(); }
		};
		proto.showPopover = popover ? () => undefined : undefined;
		proto.hidePopover = popover ? () => undefined : undefined;
		const menu = document.createElement("ul");
		menu.className = popover ? "dropdown-menu" : "cp-latest-menu";
		document.body.append(menu);
		try {
			const menuSelector = judges.find(judge => judge.id === "atcoder")!.menuSelector!;
			configureToasts({region: "CP Toolkit", menuSelector, close: () => "閉じる", settings: () => readToastSettings(undefined)});
			const handle = showToast(base);
			const host = document.body.querySelector<HTMLElement>("[data-position]")!;
			const list = toastRegion()!;
			expect(observed.has(menu) && observed.has(list)).toBe(true);
			let top = 180;
			menu.getBoundingClientRect = () => new DOMRect(400, top, 200, 300);
			const bounds = mock(() => new DOMRect(20, 120, 400, list.textContent?.includes("詳細") ? 100 : 60));
			list.getBoundingClientRect = bounds;
			const behind = () => host.hasAttribute("data-behind");
			resize!(list, 60);
			window.dispatchEvent(new Event("scroll"));
			expect(bounds).not.toHaveBeenCalled();
			resize!(menu, 300);
			expect(behind()).toBe(false); // 接しているだけ
			handle.update({title: "詳細", detail: "12 ms"});
			resize!(list, 100);
			expect(behind()).toBe(true);
			expect(host.hasAttribute("popover")).toBe(false);
			top = 300;
			window.dispatchEvent(new Event("scroll"));
			expect(behind()).toBe(false);
			top = 140;
			window.dispatchEvent(new Event("resize"));
			expect(behind()).toBe(true);
			resize!(menu, 0);
			expect(behind()).toBe(false);
			expect(host.hasAttribute("popover")).toBe(popover);
			resize!(menu, 300);
			toasts()[0]!.click();
			expect(observed.size).toBe(0);
			bounds.mockClear();
			window.dispatchEvent(new Event("scroll"));
			expect(bounds).not.toHaveBeenCalled();
		} finally {
			globalThis.ResizeObserver = original.observer;
			proto.showPopover = original.show;
			proto.hidePopover = original.hide;
			menu.remove();
		}
	});
});
