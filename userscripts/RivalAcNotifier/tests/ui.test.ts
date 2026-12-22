import {describe, expect, jest, mock, test} from "bun:test";
import {openSettingsDialog, type SettingsDialogContent, showToast} from "../src/ui";

const shadow = (): ShadowRoot => document.body.lastElementChild!.shadowRoot!;

describe("showToast", () => {
	const toasts = (): HTMLElement[] => [...shadow().querySelectorAll<HTMLElement>(".toast")];

	test("題名から問題を開け、クリックで消える", () => {
		showToast({title: "alice が A を AC", detail: "Problem A・1:00", href: "https://atcoder.jp/", tone: "solved"});
		expect(shadow().querySelector("a")?.target).toBe("_blank");
		toasts()[0]!.click();
		expect(toasts()).toHaveLength(0);
	});

	test("一覧を開くクリックでは消えない", () => {
		showToast({title: "4 件の AC", detail: "alice", lines: ["1", "2", "3", "4"], tone: "solved"});
		shadow().querySelector("summary")!.click();
		expect(toasts()).toHaveLength(1);
		expect(shadow().querySelectorAll("li")).toHaveLength(4);
	});

	test("時間が経つと消え、カーソルを乗せている間は残る", () => {
		jest.useFakeTimers();
		try {
			showToast({title: "alice が A を AC", detail: "", tone: "solved"});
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
