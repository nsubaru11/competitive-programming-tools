import {afterEach, beforeEach, describe, expect, spyOn, test} from "bun:test";
import {contestIdOf, findVirtualStart, readFavorites, taskIdOf} from "../src/site";

const START = "2026-12-22 18:05:00+0900";
const REGISTERED = `<div id="main-container"><time class="fixtime fixtime-second">${START}</time></div>`;
const UNREGISTERED = `
	<div id="main-container">
		<time class="fixtime fixtime-full">${START}</time>
		<form action="/contests/abc350/virtual/register"></form>
	</div>
	<form action="/logout"></form>
`;

const fetchMock = spyOn(globalThis, "fetch");
const warn = spyOn(console, "warn");

beforeEach(() => {
	Object.assign(globalThis, {unsafeWindow: {userScreenName: "me", getServerTime: () => 0}});
	warn.mockReset();
});

afterEach(() => {
	fetchMock.mockReset();
});

function openPage(path: string, body = ""): void {
	history.replaceState(null, "", `/contests/abc350/${path}`);
	document.body.innerHTML = body;
}

function submitForms(): void {
	for (const form of document.querySelectorAll("form")) form.dispatchEvent(new Event("submit", {cancelable: true}));
}

describe("taskIdOf", () => {
	test("問題のページだけから ID を読む", () => {
		expect(taskIdOf("/contests/abc350/tasks/abc350_a")).toBe("abc350_a");
		expect(taskIdOf("/contests/abc350/tasks")).toBeNull();
		expect(taskIdOf("/contests/abc350/tasks/abc350_a/editorial")).toBeNull();
	});
});

describe("contestIdOf", () => {
	test("コンテストのページだけから ID を取り出す", () => {
		expect(contestIdOf("/contests/abc350/tasks/abc350_a")).toBe("abc350");
		expect(contestIdOf("/contests/archive")).toBeNull();
		expect(contestIdOf("/contests/")).toBeNull();
	});
});

describe("readFavorites", () => {
	test("サイトが保存したお気に入りから、自分を除いて読む", () => {
		expect(readFavorites()).toEqual([]);
		localStorage.setItem("fav", JSON.stringify(["alice", "me", "bob"]));
		expect(readFavorites()).toEqual(["alice", "bob"]);
	});
});

describe("findVirtualStart", () => {
	test("登録のボタンを押すと、次に開いたページで参加のページを1回だけ読む", async () => {
		openPage("virtual", UNREGISTERED);
		expect(await findVirtualStart("abc350")).toBeNull();
		submitForms();

		openPage("tasks");
		fetchMock.mockResolvedValueOnce(new Response(REGISTERED));
		expect(await findVirtualStart("abc350")).toBe(Date.parse(START));
		expect(await findVirtualStart("abc350")).toBe(Date.parse(START));
		expect(fetchMock.mock.calls).toEqual([["https://atcoder.jp/contests/abc350/virtual"]]);
	});

	test("読めなければ、次に開いたページで読み直す", async () => {
		openPage("virtual", UNREGISTERED);
		await findVirtualStart("abc350");
		submitForms();

		openPage("tasks");
		fetchMock.mockResolvedValueOnce(new Response("", {status: 503}));
		expect(await findVirtualStart("abc350")).toBeNull();
		expect(warn).toHaveBeenCalledTimes(1);
		fetchMock.mockResolvedValueOnce(new Response(REGISTERED));
		expect(await findVirtualStart("abc350")).toBe(Date.parse(START));
	});

	test("参加のページを開けば記憶し、登録を取り消せば忘れる", async () => {
		openPage("virtual", REGISTERED);
		expect(await findVirtualStart("abc350")).toBe(Date.parse(START));
		openPage("standings/virtual");
		expect(await findVirtualStart("abc350")).toBe(Date.parse(START));
		openPage("virtual", UNREGISTERED);
		await findVirtualStart("abc350");
		openPage("tasks");
		expect(await findVirtualStart("abc350")).toBeNull();
		expect(fetchMock).not.toHaveBeenCalled();
	});

	test("登録と関係のないページでは、何も読まず保存もしない", async () => {
		openPage("virtual", UNREGISTERED);
		await findVirtualStart("abc350");
		openPage("tasks");
		expect(await findVirtualStart("abc350")).toBeNull();
		expect(localStorage).toHaveLength(0);
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
