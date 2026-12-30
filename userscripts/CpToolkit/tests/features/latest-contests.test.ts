import {afterEach, beforeEach, describe, expect, setSystemTime, test} from "bun:test";
import type {Feature, FeatureServices} from "@application/feature/definition";
import {latestContests} from "@features/latest-contests/index";
import {createFakeServices, FakeHttpClient, MemoryStore} from "../support/fakes";

const flush = () => new Promise(resolve => setTimeout(resolve, 0));

const run = (feature: Feature, overrides: Partial<FeatureServices> = {}, options?: unknown) => {
	return feature.run(options, createFakeServices(overrides));
};

function setFocus(focused: boolean): void {
	document.hasFocus = () => focused;
}

beforeEach(() => {
	setFocus(false);
});

describe("latestContests", () => {
	const homePage = `<table><thead><tr class="active"><th>カテゴリ</th></tr></thead><tbody>
		<tr><th>ABC <span class="glyphicon"></span></th><td><time>11/7</time></td>
			<td><span title="Algorithm">Ⓐ</span><span class="user-blue">◉</span> <a href="/contests/abc2">AtCoder Beginner Contest 2</a><br></td></tr>
		<tr><th>ADT <span class="glyphicon"></span></th><td><time>11/2</time></td>
			<td><span title="Algorithm">Ⓐ</span><span class="">◉</span> <a href="/contests/adt_easy_1">EASY</a><br>
				<span title="Algorithm">Ⓐ</span><span class="">◉</span> <a href="/contests/adt_all_1">ALL</a><br></td></tr>
	</tbody></table>
	<table><tbody><tr><td><a href="/contests/abc1">AtCoder Beginner Contest 1</a></td></tr></tbody></table>`;
	const row = (id: string, name: string, start: string, length: string) => `<tr>
		<td><a href="http://www.timeanddate.com/"><time class="fixtime">${start}</time></a></td>
		<td><span title="Algorithm">Ⓐ</span><span class="user-blue">◉</span> <a href="/contests/${id}">${name}</a></td>
		<td> ${length} </td><td>-</td></tr>`;
	const contestsPage = `
		<div id="contest-table-action"><table><tbody>${row("ahc1", "AHC 1", "2026-11-01 19:00:00+0900", "240:00")}</tbody></table></div>
		<div id="contest-table-permanent"><table><tbody><tr><td><a href="/contests/practice">practice</a></td><td>-</td></tr></tbody></table></div>
		<div id="contest-table-upcoming"><table><tbody>${row("abc2", "AtCoder Beginner Contest 2", "2026-11-07 21:00:00+0900", "01:40")}</tbody></table></div>
		<div id="contest-table-daily"><table><tbody>${row("ahc1", "AHC 1", "2026-11-01 19:00:00+0900", "240:00")}${row("adt_easy_1", "EASY", "2026-11-07 16:00:00+0900", "01:00")}</tbody></table></div>
		<div id="contest-table-recent"><table><tbody>${row("abc1", "ABC 1", "2026-10-31 21:00:00+0900", "01:40")}</tbody></table></div>`;
	const createSite = (statusOf: (url: string) => number = () => 200) => new FakeHttpClient(({url}) => ({
		status: statusOf(url),
		text: url === "/home" ? homePage : contestsPage,
	}));
	const setNow = (time: string) => setSystemTime(new Date(`2026-11-${time}+09:00`));
	const openMenu = async () => {
		document.querySelector(".cp-latest")?.dispatchEvent(new MouseEvent("mouseenter"));
		await flush();
		await flush();
	};
	const menuItems = () => [...document.querySelectorAll(".cp-latest-menu li")].map(item => item.textContent);

	afterEach(() => void setSystemTime());

	beforeEach(() => {
		setNow("01T12:00:00");
		document.body.innerHTML = '<div id="header"><ul class="header-sub_page"></ul></div>';
	});

	test("開くまで取得せず、開くと次のコンテストの表を並べる", async () => {
		const site = createSite();
		const dispose = await run(latestContests, {site, state: new MemoryStore()});
		expect(site.requests).toHaveLength(0);
		expect(menuItems()).toEqual(["読み込み中..."]);

		await openMenu();

		expect(site.requests.map(({url}) => url)).toEqual(["/home", "/contests/"]);
		expect(menuItems()).toEqual(["Ⓐ◉ AtCoder Beginner Contest 2", "Ⓐ◉ EASY", "Ⓐ◉ ALL"]);
		const mark = document.querySelector(".cp-latest-menu .user-blue");
		expect(mark?.textContent).toBe("◉");
		expect(mark?.previousElementSibling?.getAttribute("title")).toBe("Algorithm");
		const links = [...document.querySelectorAll(".cp-latest-menu a")];
		expect(links.map(link => link.getAttribute("href"))).toEqual([
			"/contests/abc2",
			"/contests/adt_easy_1",
			"/contests/adt_all_1",
		]);

		dispose?.();
		expect(document.querySelector(".cp-latest")).toBeNull();
	});

	test("開催中のコンテストを、終わるまで印を付けて先頭に出す", async () => {
		const site = createSite();
		await run(latestContests, {site, state: new MemoryStore()});
		setNow("07T16:00:01");
		await openMenu();
		expect(menuItems()).toEqual([
			"開催中Ⓐ◉ AHC 1",
			"開催中Ⓐ◉ EASY",
			"Ⓐ◉ AtCoder Beginner Contest 2",
			"Ⓐ◉ ALL",
		]);

		// 記憶が残っている間に終わったコンテストは、次回の表に残っていても出さない
		setNow("07T16:59:59");
		await openMenu();
		expect(menuItems()).toContain("開催中Ⓐ◉ EASY");
		setNow("07T17:00:00");
		await openMenu();
		expect(menuItems()).toEqual(["開催中Ⓐ◉ AHC 1", "Ⓐ◉ AtCoder Beginner Contest 2", "Ⓐ◉ ALL"]);
		expect(site.requests).toHaveLength(2);
	});

	test("同じページでも、1時間を過ぎてから開くと取り直す", async () => {
		const site = createSite();
		await run(latestContests, {site, state: new MemoryStore()});
		await openMenu();
		setNow("01T12:59:59");
		await openMenu();
		expect(site.requests).toHaveLength(2);
		setNow("01T13:00:00");
		await openMenu();
		expect(site.requests).toHaveLength(4);
	});

	test("片方だけ取得できたときは読めた方を出し、次に開いたときに取り直す", async () => {
		let failing = "/home";
		const site = createSite(url => (url === failing ? 503 : 200));
		await run(latestContests, {site, state: new MemoryStore()});
		setNow("02T12:00:00");
		await openMenu();
		expect(menuItems()).toEqual(["開催中Ⓐ◉ AHC 1"]);

		failing = "/contests/";
		await openMenu();
		expect(menuItems()).toEqual(["Ⓐ◉ AtCoder Beginner Contest 2", "Ⓐ◉ EASY", "Ⓐ◉ ALL"]);
		expect(site.requests).toHaveLength(4);
	});

	test("取得できなければ知らせ、次に開いたときに取り直す", async () => {
		let status = 503;
		const site = createSite(() => status);
		await run(latestContests, {site, state: new MemoryStore()});
		await openMenu();
		expect(menuItems()).toEqual(["取得できませんでした"]);

		status = 200;
		await openMenu();
		expect(menuItems()).toHaveLength(3);
		await openMenu();
		expect(site.requests).toHaveLength(4);
	});
});
