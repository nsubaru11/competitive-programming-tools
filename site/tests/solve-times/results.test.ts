import {afterEach, beforeEach, expect, test} from "bun:test";
import {GlobalRegistrator} from "@happy-dom/global-registrator";
import type {ContestRecord} from "../../apps/solve-times/domain/record";
import {createResults} from "../../apps/solve-times/ui/results";

beforeEach(() => GlobalRegistrator.register());
afterEach(() => GlobalRegistrator.unregister());

const record = (id: string, rated: boolean, letters = "A"): ContestRecord => ({id, start: 0, end: 6000, rated, solves: [...letters].map(letter => ({letter, elapsed: 60, wrong: 0}))});

test("0件になったことと、0件ではなくなったことを知らせ、読み終えるまでは何も知らせない", () => {
	const results = createResults();
	const notice = results.element.querySelector("[role=status]")!;
	const shown = (records: readonly ContestRecord[], isComplete: boolean): readonly string[] => {
		results.show({user: "someone", fetchedAt: 0, records}, isComplete);
		return [notice.textContent, notice.className];
	};
	// 初めの種類は ABC なので、ARC だけの記録は0件になる
	const abc = [record("abc300", true)];
	const arc = [record("arc160", true)];
	expect(shown(abc, true)).toEqual(["", "for-reader"]);
	expect(shown(arc, true)).toEqual(["条件に合う記録がありません。", "empty"]);
	expect(shown(abc, true)).toEqual(["条件に合う記録があります。", "for-reader"]);
	shown(arc, true);
	expect(shown(arc, false)).toEqual(["", "for-reader"]);
});

test("別の人に替えても、選んだ問題は読み終えるまで外さず、読み終えても無ければすべてに戻す", () => {
	const results = createResults();
	document.body.replaceChildren(results.element);
	const show = (isComplete: boolean, ...records: readonly ContestRecord[]): void => results.show({user: "someone", fetchedAt: 0, records}, isComplete);
	const choices = (): readonly HTMLInputElement[] => [...results.element.querySelectorAll<HTMLInputElement>("[name=choice-問題]")];
	const shown = (): readonly unknown[] => [
		choices().find(({checked}) => checked)?.parentElement!.textContent,
		[...results.element.querySelectorAll(".panel h2")].map(({textContent}) => textContent),
	];
	show(true, record("abc300", true, "AB"));
	choices().find(({parentElement}) => parentElement!.textContent === "B")!.click();
	expect(shown()).toEqual(["B", ["B"]]);

	results.show(null, false);
	show(false, record("abc310", true, "AC"));
	expect(shown()).toEqual(["B", []]);
	expect(choices().map(({parentElement}) => parentElement!.textContent)).toEqual(["すべて", "A", "B", "C"]);
	show(true, record("abc310", true, "AC"), record("abc311", true, "AB"));
	expect(shown()).toEqual(["B", ["B"]]);

	results.show(null, false);
	show(false, record("abc320", true, "A"));
	expect(shown()).toEqual(["B", []]);
	show(true, record("abc320", true, "A"));
	expect(shown()).toEqual(["すべて", ["A"]]);
});

test("グラフを描いた幅のままなら描き直さず、幅が変わったときと、もう一度表示したときに描く", () => {
	let width = 800;
	let notify = (): void => {};
	Object.defineProperty(HTMLElement.prototype, "clientWidth", {configurable: true, get: () => width});
	globalThis.ResizeObserver = class {
		constructor(callback: () => void) {
			notify = callback;
		}

		observe(): void {}
	} as unknown as typeof ResizeObserver;
	const results = createResults();
	const data = {user: "someone", fetchedAt: 0, records: [record("abc300", true)]};
	const drawn = (): Element | null => results.element.querySelector("svg");
	results.show(data, true);
	const first = drawn()!;
	expect(first.getAttribute("width")).toBe("800");
	notify();
	expect(drawn()).toBe(first);
	width = 500;
	notify();
	expect(drawn()!.getAttribute("width")).toBe("500");

	results.show(null, false);
	width = 0;
	notify();
	expect(drawn()!.getAttribute("width")).toBe("500");
	width = 600;
	results.show(data, true);
	expect(drawn()!.getAttribute("width")).toBe("600");
});
