import {afterEach, describe, expect, test} from "bun:test";
import {createDock, type Dock} from "@ui/dock/dock";
import {h} from "@ui/element";

describe("パネル", () => {
	let dock: Dock | undefined;

	afterEach(() => dock?.remove());

	const find = (selector: string): HTMLElement => {
		for (const host of document.body.children) {
			const element = host.shadowRoot?.querySelector<HTMLElement>(selector);
			if (element) return element;
		}
		throw new Error(`${selector} がありません`);
	};

	const open = (): Dock => {
		dock = createDock({css: "", toggleLabel: "開閉", closeLabel: "閉じる"});
		dock.addTab("A", h("div"));
		return dock;
	};

	test("タブのラベルはボタンで、押すとそのタブを選んで開く", () => {
		open().addTab("B", h("div"), {closable: true});
		const label = [...find(".dock-tabs").querySelectorAll("button")].find(({textContent}) => textContent === "B");
		expect(label?.type).toBe("button");
		label?.click();
		expect(label?.parentElement?.dataset.active).toBe("true");
		expect(find(".dock").dataset.open).toBe("true");
	});

	test("閉じた状態で作り、開閉ボタンで切り替える", () => {
		open();
		const state = () => find(".dock").dataset.open;
		expect(state()).toBe("false");
		find(".dock-toggle").click();
		expect(state()).toBe("true");
		find(".dock-toggle").click();
		expect(state()).toBe("false");
	});

	test("閉じられるタブは、中ボタンのクリックでも閉じる", () => {
		open().addTab("B", h("div"), {closable: true});
		const tab = () => [...find(".dock-tabs").children].find(({textContent}) => textContent?.startsWith("B"));
		const mouse = (type: string, target: Element, button: number): boolean => {
			const event = new MouseEvent(type, {bubbles: true, cancelable: true, button});
			target.dispatchEvent(event);
			return event.defaultPrevented;
		};
		mouse("auxclick", tab()!, 2);
		expect(tab()).toBeDefined();
		// 中ボタンの押し下げで、自動スクロールを始めない
		expect(mouse("mousedown", tab()!, 1)).toBe(true);
		mouse("auxclick", tab()!, 1);
		expect(tab()).toBeUndefined();
		// 閉じられないタブは残る
		mouse("auxclick", find(".dock-tab"), 1);
		expect(find(".dock-tabs").children).toHaveLength(1);
	});

	test("渡した要素は、どのタブでも見えるパネルの下端に置く", () => {
		const footer = h("button");
		dock = createDock({css: "", toggleLabel: "開閉", closeLabel: "閉じる", footer});
		expect(find(".dock-footer").firstElementChild).toBe(footer);
		expect(find(".dock-content").contains(footer)).toBe(false);
	});

	test("高さのドラッグは、pointerup なしで中断されても終わる", () => {
		open();
		const tabs = find(".dock-tabs");
		const content = find(".dock-content");
		tabs.setPointerCapture = () => undefined;
		const send = (type: string, clientY = 0) => tabs.dispatchEvent(new PointerEvent(type, {bubbles: true, pointerId: 1, clientY}));

		send("pointerdown", 100);
		send("pointermove", 60);
		const dragged = content.style.height;
		expect(dragged).not.toBe("");
		// 中断では pointercancel に続いて捕捉が外れる
		send("pointercancel");
		send("lostpointercapture");
		send("pointermove", 10);
		expect(content.style.height).toBe(dragged);
	});
});
