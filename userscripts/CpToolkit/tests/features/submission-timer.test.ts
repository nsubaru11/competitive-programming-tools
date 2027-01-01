import {afterEach, beforeEach, describe, expect, mock, setSystemTime, test} from "bun:test";
import {submissionTimer} from "@features/submission-timer/index";
import {shadowRoots} from "../support/dom";
import {createFakeServices} from "../support/fakes";

/** ブラウザが受け付ける setTimeout の待ち時間の上限。超えるとすぐに動く。 */
const MAX_DELAY_MS = 2 ** 31 - 1;
const START = Date.parse("2026-11-23T12:00:00Z");

type Pending = {callback: () => void; delay: number};
const realSetTimeout = globalThis.setTimeout;
const realClearTimeout = globalThis.clearTimeout;
const realSetInterval = globalThis.setInterval;
const realClearInterval = globalThis.clearInterval;
let pending: Pending[];
/** 残り時間の表示を書き換える処理。動いていなければ null。 */
let tick: (() => void) | null;

beforeEach(() => {
	pending = [];
	tick = null;
	setSystemTime(new Date(START));
	globalThis.setInterval = ((callback: () => void) => {
		tick = callback;
		return callback as unknown as ReturnType<typeof setInterval>;
	}) as typeof setInterval;
	globalThis.clearInterval = ((callback: unknown) => {
		if (tick === callback) tick = null;
	}) as typeof clearInterval;
	globalThis.setTimeout = ((callback: () => void, delay = 0) => {
		const entry = {callback, delay};
		pending.push(entry);
		return entry as unknown as ReturnType<typeof setTimeout>;
	}) as typeof setTimeout;
	globalThis.clearTimeout = ((entry: Pending | undefined) => {
		pending = pending.filter(item => item !== entry);
	}) as typeof clearTimeout;
});

afterEach(() => {
	globalThis.setTimeout = realSetTimeout;
	globalThis.clearTimeout = realClearTimeout;
	globalThis.setInterval = realSetInterval;
	globalThis.clearInterval = realClearInterval;
	setSystemTime();
});

/** 待ちの中でいちばん早いものまで時刻を進めて動かす。 */
function advance(): void {
	const next = pending.shift();
	if (!next) throw new Error("no timer is waiting");
	setSystemTime(new Date(Date.now() + next.delay));
	next.callback();
}

async function openTimer(): Promise<{submit: ReturnType<typeof mock>; schedule: (minutes: string) => void; cancel: () => void; info: () => string}> {
	document.body.innerHTML = '<button id="submit">Submit</button>';
	const submit = mock();
	document.querySelector("#submit")?.addEventListener("click", submit);
	await submissionTimer.run(undefined, createFakeServices({isOnRoute: () => true}));
	document.querySelector<HTMLButtonElement>("#submit + button")?.click();
	const root = [...document.body.children].map(element => element.shadowRoot).find(shadow => shadow?.querySelector("dialog"));
	if (!root) throw new Error("the dialog was not opened");
	const input = root.querySelector<HTMLInputElement>('input[type="number"]')!;
	const set = root.querySelector<HTMLButtonElement>(".modal-footer button")!;
	// ここまでの待ちの間に、ほかのテストが残した処理もタイマーを足すことがある。以後の操作は同期なので、ここで捨てる
	pending = [];
	return {
		submit,
		schedule(minutes: string) {
			input.value = minutes;
			set.click();
		},
		cancel: () => root.querySelector<HTMLButtonElement>(".modal-footer button:last-child")?.click(),
		info: () => root.querySelector(".modal-body p:last-child")?.textContent ?? "",
	};
}

const dialog = (): HTMLDialogElement => {
	const found = [...document.body.children].flatMap(element => element.shadowRoot?.querySelector("dialog") ?? [])[0];
	if (!found) throw new Error("the dialog was not found");
	return found;
};

describe("submissionTimer", () => {
	test("指定した分のあとに提出する", async () => {
		const {submit, schedule} = await openTimer();
		schedule("2");
		expect(pending.map(({delay}) => delay)).toEqual([2 * 60_000]);
		advance();
		expect(submit).toHaveBeenCalledTimes(1);
		expect(pending).toEqual([]);
	});

	test("上限を超える先の時刻でも、すぐには提出せず、その時刻まで待つ", async () => {
		const {submit, schedule} = await openTimer();
		schedule("36000");
		const due = START + 36000 * 60_000;
		while (Date.now() < due) {
			expect(pending).toHaveLength(1);
			expect(pending[0]!.delay).toBeLessThanOrEqual(MAX_DELAY_MS);
			expect(submit).not.toHaveBeenCalled();
			advance();
		}
		expect(Date.now()).toBe(due);
		expect(submit).toHaveBeenCalledTimes(1);
	});

	test("予約中だけ残り時間を右下に出し、押すと入力画面を開く", async () => {
		const {schedule, cancel} = await openTimer();
		const reservation = document.querySelector<HTMLElement>(".cp-submission-reservation")!;
		expect(reservation.hidden).toBe(true);
		schedule("2");
		expect(reservation.hidden).toBe(false);
		expect(reservation.textContent).toBe("提出まで00:02:00");
		setSystemTime(new Date(START + 30_000));
		tick?.();
		expect(reservation.textContent).toBe("提出まで00:01:30");
		setSystemTime(new Date(START));
		dialog().close();
		reservation.click();
		expect(dialog().open).toBe(true);
		cancel();
		expect(reservation.hidden).toBe(true);
		schedule("2");
		advance();
		expect(reservation.hidden).toBe(true);
	});

	test("待ちが延びても、表示が 0 になったら1回だけ提出する", async () => {
		const {submit, schedule} = await openTimer();
		schedule("2");
		setSystemTime(new Date(START + 2 * 60_000));
		tick?.();
		expect(submit).toHaveBeenCalledTimes(1);
		expect(pending).toEqual([]);
		expect(tick).toBeNull();
	});

	test("予定から1分以上遅れたら、提出せずに知らせる", async () => {
		const {submit, schedule, info} = await openTimer();
		schedule("2");
		setSystemTime(new Date(START + 3 * 60_000));
		pending.shift()?.callback();
		expect(submit).not.toHaveBeenCalled();
		expect(info()).toBe("予定の時刻を過ぎたため、提出しませんでした。");
		dialog().close();
		expect(shadowRoots().some(root => root.querySelector(".toast")?.textContent?.includes("提出しませんでした"))).toBe(true);
		expect(document.querySelector<HTMLElement>(".cp-submission-reservation")?.hidden).toBe(true);
		expect(tick).toBeNull();
	});

	test("裏のタブで遅れに気付いたら、タブに戻ったときに知らせる", async () => {
		const {submit, schedule} = await openTimer();
		const warned = () => shadowRoots().some(root => root.querySelector(".toast")?.textContent?.includes("提出しませんでした"));
		schedule("2");
		dialog().close();
		Object.defineProperty(document, "hidden", {configurable: true, value: true});
		try {
			setSystemTime(new Date(START + 3 * 60_000));
			tick?.();
			expect(submit).not.toHaveBeenCalled();
			expect(warned()).toBe(false);
		} finally {
			Reflect.deleteProperty(document, "hidden");
		}
		document.dispatchEvent(new Event("visibilitychange"));
		expect(warned()).toBe(true);
	});

	test("今日でない予約は日付も示し、日時として表せない先は予約しない", async () => {
		const {schedule, info} = await openTimer();
		schedule("2");
		expect(info()).toContain(new Date(START + 2 * 60_000).toLocaleTimeString());
		expect(info()).not.toContain(new Date(START).toLocaleDateString());
		schedule("36000");
		expect(info()).toContain(new Date(START + 36000 * 60_000).toLocaleString());
		schedule("1e15");
		expect(pending).toEqual([]);
		expect(info()).not.toContain("Invalid Date");
	});
});
