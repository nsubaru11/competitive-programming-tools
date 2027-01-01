import {afterEach, expect, test} from "bun:test";
import {GlobalRegistrator} from "@happy-dom/global-registrator";
import {createHistoryCache, type ProblemsSubmission} from "@cp-tools/shared/site";
import {submission} from "./fake-api";

const START = Date.parse("2023-04-29T21:00+09:00") / 1000;
const ATTENDED = [{ContestScreenName: "abc300.contest.atcoder.jp", StartTime: "2023-04-29T21:00:00+09:00", EndTime: "2023-04-29T22:40:00+09:00", IsRated: true}];
const solved = (user: string): readonly ProblemsSubmission[] => [{...submission(1, START + 60, "abc300", "a", "AC"), user_id: user}];
let opened = 0;
/** 送った URL。 */
let requests: string[];

/** AtCoder Problems が、ID ごとに返す成績と提出。ここに無い人には、どちらも空の一覧を返す。null なら、提出を読めない。 */
type People = Readonly<Record<string, {readonly attended: readonly unknown[]; readonly submissions: readonly ProblemsSubmission[] | null}>>;

/** saved の人の提出を保存したブラウザで、画面を開く。 */
async function open(people: People, hash = "", saved: readonly string[] = []): Promise<void> {
	GlobalRegistrator.register({url: `https://example.test/solve-times/${hash}`});
	document.body.innerHTML = '<div id="app"></div>';
	requests = [];
	for (const user of saved) createHistoryCache(localStorage).set({user, until: START + 86400, readUntil: START + 86400, submissions: solved(user)});
	globalThis.fetch = ((url: string) => {
		requests.push(url);
		const user = /users\/(\w+)|user=(\w+)/.exec(url)!.slice(1).find(Boolean)!;
		const found = people[user.toLowerCase()] ?? {attended: [], submissions: []};
		const body = url.includes("/history/") ? found.attended : found.submissions;
		return Promise.resolve(body === null ? new Response("", {status: 503}) : Response.json(body));
	}) as unknown as typeof fetch;
	// ブラウザと違い、happy-dom は replaceState でも hashchange を起こす
	addEventListener("hashchange", event => event.stopImmediatePropagation());
	// main.ts は読み込むと動き出すので、テストごとに名前を変えて、初めから動かす
	await import(`../../apps/solve-times/main.ts?${++opened}`);
}

afterEach(() => GlobalRegistrator.unregister());

function enterUser(user: string): void {
	const input = document.querySelector<HTMLInputElement>("#user")!;
	input.value = user;
	input.form!.requestSubmit();
}
/** 成績と提出を、1.1秒の間隔を空けて読み終えるまで待つ。 */
async function finish(): Promise<void> {
	while (!document.querySelector<HTMLElement>(".loading")!.hidden || message().endsWith("…")) await Bun.sleep(10);
}
const message = (): string => document.querySelector(".status [role=status]")!.textContent;
/** グラフの数と URL の # の後ろ。 */
const shown = (): readonly unknown[] => [document.querySelector(".panels")!.closest("[hidden]") === null ? document.querySelectorAll(".panels > *").length : 0, location.hash];

test("提出が見つかるまでは前の人のグラフと URL を残し、見つかったら切り替える", async () => {
	await open({first: {attended: ATTENDED, submissions: solved("first")}, second: {attended: ATTENDED, submissions: solved("Second")}}, "", ["first"]);
	enterUser("first");
	expect(shown()[1]).toBe("#user=first");
	await finish();
	expect(shown()).toEqual([1, "#user=first"]);

	expect(requests).toHaveLength(2);
	enterUser("some one");
	expect([message(), ...shown(), requests.length]).toEqual(["AtCoder の ID ではありません。", 1, "#user=first", 2]);

	enterUser("nobody");
	expect([message(), ...shown()]).toEqual(["nobody さんの記録を読んでいます…", 1, "#user=first"]);
	await finish();
	expect([message(), ...shown()]).toEqual(["提出が見つかりませんでした。ID を確かめてください。", 1, "#user=first"]);

	enterUser("second");
	expect(shown()).toEqual([1, "#user=first"]);
	await finish();
	expect([message(), ...shown()]).toEqual([expect.stringMatching(/^Second さん（/), 1, "#user=Second"]);
	expect(document.querySelector<HTMLInputElement>("#user")!.value).toBe("Second");

	// 保存してある人には、すぐに切り替える
	enterUser("first");
	expect(shown()[1]).toBe("#user=first");
}, 15_000);

test("提出を読めなくても、前の人のグラフと URL を残す", async () => {
	await open({first: {attended: ATTENDED, submissions: solved("first")}, second: {attended: ATTENDED, submissions: null}}, "#user=first");
	await finish();
	expect(shown()).toEqual([1, "#user=first"]);
	enterUser("second");
	await finish();
	expect([message(), ...shown()]).toEqual([expect.stringMatching(/^AtCoder Problems が混み合っている/), 1, "#user=first"]);
}, 10_000);

test("URL から開いた人の提出が見つからなければ、前の人がいなくても知らせる", async () => {
	await open({}, "#user=nobody");
	await finish();
	expect([message(), ...shown()]).toEqual(["提出が見つかりませんでした。ID を確かめてください。", 0, "#user=nobody"]);
});

test("提出はあるが、対象のコンテストの記録が無い人にも切り替える", async () => {
	await open({someone: {attended: [], submissions: [submission(1, START, "ahc020", "a", "AC")]}});
	enterUser("someone");
	await finish();
	expect([message(), ...shown()]).toEqual(["someone さんの記録は見つかりませんでした。", 0, "#user=someone"]);
});
