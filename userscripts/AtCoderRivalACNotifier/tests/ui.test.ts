import {describe, expect, jest, mock, test} from "bun:test";
import type {Solve} from "../src/rivals";
import {openSettingsDialog, type SettingsDialogContent, showMeter, showNotice, showSolves} from "../src/ui";
import {MINUTE_MS, TASKS} from "./fixtures";

const shadow = (): ShadowRoot => document.body.lastElementChild!.shadowRoot!;

describe("画面内の通知", () => {
	const toasts = (): HTMLElement[] => [...shadow().querySelectorAll<HTMLElement>(".toast")];
	const hrefOf = (taskId: string): string => `https://atcoder.jp/${taskId}`;
	const [a, b] = [TASKS[0]!, TASKS[1]!];
	const alice: Solve = {user: "alice", task: a, elapsedMs: MINUTE_MS, penalty: 1};
	const peers: Solve = {user: "レート1200±100", task: a, elapsedMs: 2 * MINUTE_MS, penalty: 0, count: 6};

	test("1件なら、問題の記号の横に名前、時刻、ペナルティを出し、クリックで消える", () => {
		showSolves([{task: a, solves: [alice]}], hrefOf);
		const badge = shadow().querySelector<HTMLAnchorElement>("a.badge")!;
		expect([badge.textContent, badge.href, badge.target]).toEqual(["A", hrefOf("abc350_a"), "_blank"]);
		expect(shadow().querySelector(".toast-title")?.textContent).toBe("alice");
		expect(shadow().querySelector(".toast-detail")?.textContent).toBe("1:00(1)");
		expect(shadow().querySelector(".penalty")?.textContent).toBe("(1)");
		toasts()[0]!.click();
		expect(toasts()).toHaveLength(0);
	});

	test("まとめた通知は、問題ごとに全員を並べる", () => {
		showSolves([{task: a, solves: [alice, peers]}, {task: b, solves: [{...alice, task: b, penalty: 0}]}], hrefOf);
		const entries = [...shadow().querySelectorAll(".entry > div")];
		expect(entries.map(entry => [...entry.children].map(({textContent}) => textContent))).toEqual([
			["alice 1:00(1)", "レート1200±100の6人がAC 2:00"],
			["alice 1:00"],
		]);
	});

	test("レートの近い人たちだけの AC は、記号を点線で囲む", () => {
		for (const [solves, dashed] of [[[peers], true], [[alice], false], [[alice, peers], false]] as const) {
			showSolves([{task: a, solves}], hrefOf);
			expect([...shadow().querySelectorAll(".badge")].at(-1)?.classList.contains("dashed")).toBe(dashed);
		}
	});

	test("お知らせのボタンを押すと、対処の画面を開いて消える", () => {
		const onClick = mock(() => undefined);
		showNotice({title: "作れません", detail: "", action: {label: "設定を開く", onClick}});
		shadow().querySelector<HTMLButtonElement>(".entry button")!.click();
		expect(onClick).toHaveBeenCalledTimes(1);
		expect(toasts()).toHaveLength(0);
	});

	test("時間が経つと消え、カーソルを乗せている間は残る", () => {
		jest.useFakeTimers();
		try {
			showSolves([{task: a, solves: [alice]}], hrefOf);
			const [toast] = toasts();
			toast!.dispatchEvent(new Event("pointerenter"));
			jest.advanceTimersByTime(60_000);
			expect(toasts()).toHaveLength(1);
			toast!.dispatchEvent(new Event("pointerleave"));
			jest.advanceTimersByTime(10_000);
			expect(toasts()).toHaveLength(0);
		} finally {
			jest.useRealTimers();
		}
	});
});

describe("showMeter", () => {
	const progressOf = (solved: number) => ({rating: 1200, gap: 100, counted: {size: 40, solved}});
	const HEADING = '<div id="row"><span class="h2">A - Problem A</span><span id="task-lang-btn"></span></div>';
	const meters = (): Element[] => [...document.querySelectorAll("#row > div")];
	const fill = (): HTMLElement => meters()[0]!.shadowRoot!.querySelector<HTMLElement>(".meter-fill")!;

	const text = (): string | undefined => meters()[0]?.shadowRoot?.querySelector(".meter")?.textContent;

	test("問題名の上に行を作り、読み終わるまでは集計中と出し、同じメーターを伸ばす", () => {
		document.body.innerHTML = HEADING;
		showMeter({...progressOf(0), counted: null});
		const [first] = meters();
		expect(document.querySelector("#row")?.firstElementChild).toBe(first!);
		expect([fill().style.width, text()]).toEqual(["0%", "レート1200±100集計中"]);
		showMeter(progressOf(10));
		expect(fill().style.width).toBe("25%");
		showMeter(progressOf(20));
		expect(meters()).toEqual([first!]);
		expect([fill().style.width, text()]).toEqual(["50%", "レート1200±10020/40人"]);
		// 見出しの文字を読む他のスクリプトに、メーターの文字を混ぜない
		expect(document.querySelector("#row")?.textContent).toBe("A - Problem A");
	});

	test("数えられなくなったら片付け、見出しが無いページでは何もしない", () => {
		document.body.innerHTML = HEADING;
		showMeter(progressOf(10));
		showMeter(null);
		expect(meters()).toHaveLength(0);
		document.body.innerHTML = "";
		showMeter(progressOf(10));
		expect(document.body.childElementCount).toBe(0);
	});
});

describe("openSettingsDialog", () => {
	const DESKTOP = {label: "desktop", checked: true, onChange: () => undefined};
	const open = (content: Partial<SettingsDialogContent> = {}): HTMLDialogElement => {
		openSettingsDialog({favorites: {scenes: [], people: []}, peer: {scenes: [], rating: []}, desktop: DESKTOP, ...content});
		return shadow().querySelector("dialog")!;
	};

	test("切り替えた内容を渡す", () => {
		const onChange = mock((_checked: boolean) => undefined);
		const dialog = open({favorites: {scenes: [], people: [{label: "alice", checked: true, onChange}]}});
		const input = dialog.querySelector<HTMLInputElement>("input[type=checkbox]")!;
		expect(input.checked).toBe(true);
		input.checked = false;
		input.dispatchEvent(new Event("change"));
		expect(onChange).toHaveBeenCalledWith(false);
	});

	test("お気に入りが無ければ、登録のページを案内する", () => {
		expect(open().querySelector("a")?.href).toBe("https://atcoder.jp/settings/fav");
	});

	test("数として読めない欄が残る間は、理由を表示する", () => {
		const field = {value: "", placeholder: "", onChange: (text: string) => text === "100"};
		const dialog = open({peer: {scenes: [], rating: [{...field, label: "レート"}, {...field, label: "±"}]}});
		const [rating, gap] = dialog.querySelectorAll<HTMLInputElement>("input[type=text]");
		const error = dialog.querySelector<HTMLElement>(".error")!;
		const enter = (input: HTMLInputElement | undefined, value: string): void => {
			input!.value = value;
			input!.dispatchEvent(new Event("change"));
		};
		enter(rating, "abc");
		enter(gap, "100");
		expect(error.hidden).toBe(false);
		enter(rating, "100");
		expect(error.hidden).toBe(true);
	});

	test("開いている間は重ねて開かず、閉じると画面を片付ける", () => {
		const dialog = open();
		expect(open()).toBe(dialog);
		expect(document.body.childElementCount).toBe(1);
		dialog.close();
		expect(document.body.childElementCount).toBe(0);
		open();
		expect(document.body.childElementCount).toBe(1);
	});
});
