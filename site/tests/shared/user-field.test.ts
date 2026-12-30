import {afterEach, beforeEach, expect, test} from "bun:test";
import {GlobalRegistrator} from "@happy-dom/global-registrator";
import {createRecentUsers, createUserField, MemoryStorage} from "@cp-tools/shared/site";

let input: HTMLInputElement;
let submitted: string[];

beforeEach(() => {
	GlobalRegistrator.register();
	input = document.createElement("input");
	input.id = "user";
	submitted = [];
	const form = document.createElement("form");
	form.append(createUserField(input, createRecentUsers(new MemoryStorage(), {users: () => ["alice", "bob", "carol"]})));
	form.addEventListener("submit", event => {
		event.preventDefault();
		submitted.push(input.value);
	});
	document.body.append(form);
	input.focus();
});
afterEach(() => GlobalRegistrator.unregister());

const popup = (): HTMLElement => document.querySelector<HTMLElement>(".suggestions")!;
const shown = (): readonly string[] => popup().hidden ? [] : [...popup().querySelectorAll(".user")].map(({textContent}) => textContent);
const buttonOf = (user: string, className: string): HTMLButtonElement => [...popup().querySelectorAll("li")].find(row => row.querySelector(".user")!.textContent === user)!.querySelector<HTMLButtonElement>(`.${className}`)!;
const press = (key: string): boolean => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", {key, bubbles: true, cancelable: true}));
const type = (text: string): void => {
	input.value = text;
	input.dispatchEvent(new Event("input", {bubbles: true}));
};

test("欄を押すと履歴を並べ、打った文字で絞り込み、選ぶと確定する", () => {
	expect(shown()).toEqual([]);
	input.click();
	expect(shown()).toEqual(["alice", "bob", "carol"]);
	type("O");
	expect(shown()).toEqual(["bob", "carol"]);
	buttonOf("carol", "user").click();
	expect([shown(), submitted]).toEqual([[], ["carol"]]);
});

test("1件ずつ消しても、候補を開いたままにし、確定しない", () => {
	input.click();
	buttonOf("bob", "remove").click();
	expect([shown(), submitted]).toEqual([["alice", "carol"], []]);
	expect(document.activeElement).toBe(input);
});

test("最後の1件まで消すと、候補を閉じる", () => {
	input.click();
	for (const user of ["alice", "bob", "carol"]) buttonOf(user, "remove").click();
	expect(shown()).toEqual([]);
	input.click();
	expect([shown(), input.getAttribute("aria-expanded")]).toEqual([[], "false"]);
});

test("キーボードで選び、消した後も続けて操作できる", () => {
	press("ArrowDown");
	press("ArrowDown");
	expect(document.activeElement).toBe(buttonOf("bob", "user"));
	const remove = buttonOf("bob", "remove");
	remove.focus();
	remove.click();
	expect(document.activeElement).toBe(buttonOf("carol", "remove"));
	press("ArrowUp");
	expect(document.activeElement).toBe(buttonOf("alice", "user"));
	press("ArrowUp");
	expect(document.activeElement).toBe(input);
	press("Escape");
	expect(shown()).toEqual([]);
});
