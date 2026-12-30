import {describe, expect, jest, mock, test} from "bun:test";
import type {Solve} from "../src/rivals";
import {desktopBadge, openSettingsDialog, type SettingsDialogContent, showMeter, showNotice, showSolves} from "../src/ui";
import {MINUTE_MS, TASKS} from "./fixtures";

const shadow = (): ShadowRoot => document.body.lastElementChild!.shadowRoot!;

describe("画面内の通知", () => {
	const toasts = (): HTMLElement[] => [...shadow().querySelectorAll<HTMLElement>(".toast")];
	const [a, b] = [TASKS[0]!, TASKS[1]!];
	const alice: Solve = {user: "alice", task: a, elapsedMs: MINUTE_MS, penalty: 1};
	const peers: Solve = {user: "レート1200±100", task: a, elapsedMs: 2 * MINUTE_MS, penalty: 0, stage: 2};

	test("1件なら、問題の記号の横に名前、時刻、ペナルティを出し、クリックで消える", () => {
		showSolves("abc350", [{task: a, solves: [alice]}]);
		const badge = shadow().querySelector<HTMLAnchorElement>("a.badge")!;
		expect([badge.textContent, badge.href, badge.target]).toEqual(["A", "https://atcoder.jp/contests/abc350/tasks/abc350_a", "_blank"]);
		expect(shadow().querySelector(".single")?.textContent).toBe("alice1:00(1)");
		expect(shadow().querySelector(".penalty")?.textContent).toBe("(1)");
		toasts()[0]!.click();
		expect(toasts()).toHaveLength(0);
	});

	test("まとめた通知は、問題ごとに全員を並べる", () => {
		showSolves("abc350", [{task: a, solves: [alice, peers]}, {task: b, solves: [{...alice, task: b, penalty: 0}]}]);
		const entries = [...shadow().querySelectorAll(".entry > div")];
		const cells = entries.map(entry => [...entry.children].map(line => [...line.children].map(({textContent}) => textContent)));
		expect(cells).toEqual([[["alice", "1:00(1)"], ["レート1200±100の半数がAC", "2:00"]], [["alice", "1:00"]]]);
	});

	test("レートの近い人たちの AC には、届いた段階を棒と文字で付ける", () => {
		showSolves("abc350", [{task: a, solves: [peers]}]);
		expect(shadow().querySelector(".single")?.textContent).toBe("レート1200±100半数がAC2:00");
		const fill = shadow().querySelector<HTMLElement>(".bar-fill")!;
		expect([fill.style.width, fill.dataset.stage]).toEqual(["50%", "2"]);
	});

	test("デスクトップ通知の帯は、1件なら問題の記号、複数なら件数にし、測るための要素を残さない", () => {
		expect(desktopBadge("abc350", [alice]).text).toBe("A");
		expect(document.body.children).toHaveLength(0);
		expect(desktopBadge("abc350", [alice, peers])).toEqual({text: "2件", color: "#0969da"});
	});

	test("問題の記号の色は、コンテストの種類に合わせ、分からなければ後ろの問題ほど濃い青にする", () => {
		const badgeOf = (contestId: string, label: string): HTMLElement => {
			showSolves(contestId, [{task: {...a, label}, solves: [alice]}]);
			return [...shadow().querySelectorAll<HTMLElement>(".badge")].at(-1)!;
		};
		expect([["abc350", "A"], ["abc299", "Ex"], ["awc0001", "B"], ["arc190", "F"], ["agc070", "F"]].map(([contest, label]) => badgeOf(contest!, label!).dataset.level))
			.toEqual(["black", "orange", "gray", "red", "gold"]);
		const others = ["A", "C", "Z", "001"].map(label => badgeOf("jsc2021", label));
		expect(others.map(badge => [badge.dataset.level, badge.style.getPropertyValue("--rn-depth")])).toEqual([
			[undefined, "0"],
			[undefined, "2"],
			[undefined, "7"],
			[undefined, "0"],
		]);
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
			showSolves("abc350", [{task: a, solves: [alice]}]);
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
	const fill = (): HTMLElement => meters()[0]!.shadowRoot!.querySelector<HTMLElement>(".bar-fill")!;

	const text = (): string | undefined => meters()[0]?.shadowRoot?.querySelector(".meter")?.textContent;

	test("問題名の上に行を作り、読み終わるまでは集計中と出し、同じメーターを伸ばす", () => {
		document.body.innerHTML = HEADING;
		showMeter({...progressOf(0), counted: null});
		const [first] = meters();
		expect(document.querySelector("#row")?.firstElementChild).toBe(first!);
		expect([fill().style.width, text()]).toEqual(["0%", "レート1200±100集計中"]);
		showMeter(progressOf(10));
		expect([fill().style.width, fill().dataset.stage]).toEqual(["25%", "1"]);
		showMeter(progressOf(20));
		expect(meters()).toEqual([first!]);
		expect([fill().style.width, fill().dataset.stage, text()]).toEqual(["50%", "2", "レート1200±10020/40人"]);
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
		openSettingsDialog({favorites: {scenes: [], people: []}, peer: {scenes: [], rating: [], stages: []}, desktop: DESKTOP, ...content});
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
		const dialog = open({peer: {scenes: [], rating: [{...field, label: "レート"}, {...field, label: "±"}], stages: []}});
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
