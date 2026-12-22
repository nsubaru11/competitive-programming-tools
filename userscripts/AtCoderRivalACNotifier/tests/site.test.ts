import {afterEach, beforeEach, describe, expect, spyOn, test} from "bun:test";
import {contestIdOf, findVirtualStart, readFavorites, readOwnRating, taskIdOf, updateOwnRating} from "../src/site";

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

describe("自分のレート", () => {
	const HOUR_MS = 60 * 60 * 1000;
	const result = (rating: number, rated = true) => ({IsRated: rated, NewRating: rating});
	const openAt = (now: number, userScreenName = "me"): void => {
		Object.assign(globalThis, {unsafeWindow: {userScreenName, getServerTime: () => now}});
	};

	test("成績の履歴から、レートの付いた最後のコンテストの後のレートを読む", async () => {
		expect(readOwnRating()).toBeNull();
		fetchMock.mockResolvedValueOnce(Response.json([result(1150), result(1204), result(0, false)]));
		await updateOwnRating();
		expect(readOwnRating()).toBe(1204);
		expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(["https://atcoder.jp/users/me/history/json"]);
	});

	test("しばらくは読み直さず、時間がたてば読み直す", async () => {
		fetchMock.mockResolvedValueOnce(Response.json([result(1204)]));
		await updateOwnRating();
		openAt(6 * HOUR_MS - 1);
		await updateOwnRating();
		expect(fetchMock).toHaveBeenCalledTimes(1);
		openAt(6 * HOUR_MS);
		fetchMock.mockResolvedValueOnce(Response.json([result(1204), result(1250)]));
		await updateOwnRating();
		expect(readOwnRating()).toBe(1250);
	});

	test("読めなければ前のレートを使い、次に読み直す", async () => {
		fetchMock.mockResolvedValueOnce(Response.json([result(1204)]));
		await updateOwnRating();
		openAt(6 * HOUR_MS);
		fetchMock.mockResolvedValueOnce(new Response("", {status: 503}));
		await updateOwnRating();
		expect(readOwnRating()).toBe(1204);
		expect(warn).toHaveBeenCalledTimes(1);
		fetchMock.mockResolvedValueOnce(Response.json([result(1250)]));
		await updateOwnRating();
		expect(readOwnRating()).toBe(1250);
	});

	test("レートが無いことも記憶し、別のユーザーの記録とは分ける", async () => {
		fetchMock.mockResolvedValueOnce(Response.json([]));
		await updateOwnRating();
		await updateOwnRating();
		expect(readOwnRating()).toBeNull();
		expect(fetchMock).toHaveBeenCalledTimes(1);
		openAt(0, "other");
		fetchMock.mockResolvedValueOnce(Response.json([result(800)]));
		await updateOwnRating();
		expect(readOwnRating()).toBe(800);
	});

	test("ログインしていなければ読まない", async () => {
		openAt(0, "");
		await updateOwnRating();
		expect(fetchMock).not.toHaveBeenCalled();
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
