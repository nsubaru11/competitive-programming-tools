import {afterEach, expect, test} from "bun:test";
import {GlobalRegistrator} from "@happy-dom/global-registrator";
import type {LabelData} from "../../apps/problem-labels/domain/data-reader";
import {ABC_ONLY, LABELS, problemOf, SERIES, solution} from "./sample-data";

const DATA: LabelData = {
	series: ABC_ONLY,
	labels: LABELS,
	problems: [
		problemOf("300 C", {title: "Cross", difficulty: 380, solutions: [solution(["union-find"], 1), solution(["lca"])]}),
		problemOf("300 F", {title: "More Holidays", difficulty: 1500, solutions: [solution(["tree-dp", "union-find"], 3, 4)]}),
		problemOf("301 A", {title: "Overall Winner"}),
	],
};
let opened = 0;

/** 画面を開き、データを読み終えるまで待つ。 */
async function open(hash = "", response = new Response(JSON.stringify(DATA))): Promise<void> {
	GlobalRegistrator.register({url: `https://example.test/problem-labels/${hash}`});
	document.body.innerHTML = '<div id="app"></div><script type="text/plain" data-json="data.json"></script>';
	globalThis.fetch = (() => Promise.resolve(response)) as unknown as typeof fetch;
	// main.ts は読み込むと動き出すので、テストごとに名前を変えて、初めから動かす
	await import(`../../apps/problem-labels/main.ts?${++opened}`);
}

afterEach(() => GlobalRegistrator.unregister());

const statusText = (): string => document.querySelector(".status")!.textContent;
const titles = (): readonly string[] => [...document.querySelectorAll(".problem .title")].map(({textContent}) => textContent);
const textsOf = (selector: string): readonly string[] => [...document.querySelectorAll(selector)].map(({textContent}) => textContent);
/** ラベルを選ぶ欄の、name の行。 */
const labelRow = (name: string): HTMLElement => [...document.querySelectorAll<HTMLElement>(".tree .label")].find(row => row.querySelector("span")!.textContent === name)!;
const boxOf = (name: string): HTMLInputElement => labelRow(name).querySelector("input")!;

test("ラベルを選ぶと、そのラベルの問題だけを並べる", async () => {
	await open();
	expect(statusText()).toBe("3問");
	boxOf("グラフ").click();
	expect(titles()).toEqual(["Cross", "More Holidays"]);
	expect(textsOf(".selection button")).toEqual(["グラフ"]);
	document.querySelector<HTMLElement>(".selection button")!.click();
	expect(statusText()).toBe("3問");
	expect(boxOf("グラフ").checked).toBeFalse();
});

test("ラベルごとの数は、今の条件に合う問題から数える", async () => {
	await open("#letter=F");
	expect(titles()).toEqual(["More Holidays"]);
	expect(["動的計画法", "木", "最小共通祖先"].map(name => labelRow(name).querySelector(".count")!.textContent)).toEqual(["1", "1", "0"]);
});

test("URL にあるラベルは、枝を開いて見えるようにする", async () => {
	await open("#label=lca");
	expect(boxOf("最小共通祖先").checked).toBeTrue();
	expect(boxOf("最小共通祖先").closest("ul[hidden]")).toBeNull();
	expect([boxOf("グラフ").indeterminate, boxOf("動的計画法").indeterminate]).toEqual([true, false]);
	expect(boxOf("木とグラフの DP").closest("ul[hidden]")).not.toBeNull();
});

test("問題のラベルは、行を開くか、表示に切り替えるまで見せない", async () => {
	await open("#label=union-find&label=graph");
	expect(textsOf(".problems h2")).toEqual(["1つの解法に、ラベルがそろう問題（1問）", "ラベルが別々の解法にある問題（1問）"]);
	expect(textsOf(".problem .labels")).toEqual([]);

	const row = document.querySelector<HTMLDetailsElement>("details.problem")!;
	row.open = true;
	row.dispatchEvent(new Event("toggle"));
	expect(textsOf(".solutions .labels a")).toEqual(["木 DP", "Union-Find"]);
	expect([...document.querySelectorAll<HTMLAnchorElement>(".source a")].map(({href}) => href)).toEqual(["https://atcoder.jp/contests/abc300/editorial/3", "https://atcoder.jp/contests/abc300/editorial/4"]);

	document.querySelector<HTMLInputElement>(".reveal input")!.click();
	expect(textsOf(".heading .labels")).toEqual(["木 DPUnion-Find", "Union-Find最小共通祖先"]);
});

test("コンテストの種類が2つ以上あれば、種類で絞り込める", async () => {
	await open();
	expect(textsOf(".filters legend")).toEqual(["難易度", "問題", "回"]);
	await GlobalRegistrator.unregister();

	const shared = problemOf("042 C", {id: "arc058_a", title: "Shared", also: [{contest: "arc058", letter: "C"}]});
	await open("", new Response(JSON.stringify({...DATA, series: SERIES, problems: [shared, ...DATA.problems]})));
	expect(textsOf(".filters legend")).toEqual(["難易度", "コンテスト", "問題", "回"]);
	[...document.querySelectorAll<HTMLElement>(".filters label")].find(({textContent}) => textContent === "ARC")!.click();
	expect(titles()).toEqual(["Shared"]);
	expect(textsOf(".problem .name span")).toEqual(["ABC042 C", "ARC058 C"]);
});

test("名前でラベルを探して選ぶ", async () => {
	await open();
	const input = document.querySelector<HTMLInputElement>(".picker > input")!;
	input.value = "DSU";
	input.dispatchEvent(new Event("input"));
	expect(textsOf(".matches .label")).toEqual(["Union-Find2"]);
	document.querySelector<HTMLInputElement>(".matches input")!.click();
	expect(statusText()).toBe("2問");
});

test("当てはまる問題が無いときと、データを読めないときは、画面で伝える", async () => {
	await open("#q=nothing");
	expect(statusText()).toBe("当てはまる問題がありません。条件を減らしてください。");
	await GlobalRegistrator.unregister();
	await open("", new Response("", {status: 500}));
	expect(statusText()).toBe("問題を読み込めませんでした。ページを再読み込みしてください。（HTTP 500）");
});

test("ICPC の問題では、AOJ と審判団の講評へのリンクを出す", async () => {
	const series = [...ABC_ONLY, {id: "icpc-domestic", name: "ICPC 国内予選", short: "ICPC", site: "icpc"}];
	const problems = [problemOf("icpc-domestic2013 A", {id: "1186", title: "Old", solutions: [solution(["lca"])]}), problemOf("icpc-domestic2025 A", {id: "1681", title: "New", solutions: [solution(["lca"], "commentary")]})];
	await open("#contest=icpc-domestic", new Response(JSON.stringify({...DATA, series, problems: [...problems, ...DATA.problems]})));
	expect(textsOf(".problem .name span")).toEqual(["ICPC2025 A", "ICPC2013 A"]);
	expect([...document.querySelectorAll<HTMLInputElement>(".range input")].map(({placeholder}) => placeholder)).toEqual(["2013", "2025"]);
	for (const row of document.querySelectorAll<HTMLDetailsElement>("details.problem")) {
		row.open = true;
		row.dispatchEvent(new Event("toggle"));
	}
	expect(textsOf(".source")).toEqual(["講評", "講評に無い解法"]);
	expect(textsOf(".links")).toEqual(["問題審判団の講評", "問題"]);
	expect(document.querySelector<HTMLAnchorElement>(".problem .title a")!.href).toBe("https://onlinejudge.u-aizu.ac.jp/problems/1681");
});
