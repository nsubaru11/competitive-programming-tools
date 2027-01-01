import {afterEach, expect, test} from "bun:test";
import {GlobalRegistrator} from "@happy-dom/global-registrator";
import type {LabelData} from "../../apps/problem-atlas/domain/data-reader";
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
	GlobalRegistrator.register({url: `https://example.test/problem-atlas/${hash}`});
	document.body.innerHTML = '<div id="app"></div><script type="text/plain" data-json="data.json"></script>';
	globalThis.fetch = (() => Promise.resolve(response)) as unknown as typeof fetch;
	// main.ts は読み込むと動き出すので、テストごとに名前を変えて、初めから動かす
	await import(`../../apps/problem-atlas/main.ts?${++opened}`);
}

afterEach(() => GlobalRegistrator.unregister());

const statusText = (): string => document.querySelector(".status")!.textContent;
const titles = (): readonly string[] => [...document.querySelectorAll(".problem .title a")].map(({textContent}) => textContent);
const textsOf = (selector: string): readonly string[] => [...document.querySelectorAll(selector)].map(({textContent}) => textContent);
/** ラベルを選ぶ欄の、name の行。 */
const labelRow = (name: string): HTMLElement => [...document.querySelectorAll<HTMLElement>(".tree .label")].find(row => row.querySelector("span")!.textContent === name)!;
const openRow = (row: HTMLDetailsElement): void => {
	row.open = true;
	row.dispatchEvent(new Event("toggle"));
};
/** ID を入れて Enter を押す。responses は、AtCoder Problems が順に返す応答。送った URL を記録する。 */
function enterUser(user: string, ...responses: readonly Response[]): readonly string[] {
	const requests: string[] = [];
	const rest = [...responses];
	globalThis.fetch = ((url: string) => {
		requests.push(url);
		return Promise.resolve(rest.shift());
	}) as unknown as typeof fetch;
	const input = document.querySelector<HTMLInputElement>(".account input")!;
	input.value = user;
	input.form!.requestSubmit();
	return requests;
}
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

/** 開いた行のラベル。伏せてある段は ■ にする。 */
const trails = (): readonly string[] => [...document.querySelectorAll(".solutions .label-trail")].map(trail => [...trail.children].map(({tagName, textContent}) => tagName === "BUTTON" ? "■" : textContent).join(""));
const cover = (): HTMLElement => document.querySelector<HTMLElement>(".label-trail button")!;

test("問題のラベルは、行を開くと分野だけを見せ、伏せた続きを1段ずつめくれる", async () => {
	await open("#label=union-find&label=graph");
	expect(textsOf(".problems h2")).toEqual(["1つの解法に、ラベルがそろう問題（1問）", "ラベルが別々の解法にある問題（1問）"]);
	expect(textsOf(".problem .labels")).toEqual([]);

	openRow(document.querySelector("details.problem")!);
	const all = document.querySelector<HTMLButtonElement>(".open-all")!;
	expect(trails()).toEqual(["グラフ›■›■", "Union-Find"]);
	cover().click();
	expect([trails(), textsOf(".turned"), all.hidden]).toEqual([["グラフ›木›■", "Union-Find"], ["木"], false]);
	cover().click();
	expect([trails(), textsOf(".turned"), all.hidden]).toEqual([["グラフ›木›木 DP", "Union-Find"], ["木 DP"], true]);
	expect([...document.querySelectorAll<HTMLAnchorElement>(".source a")].map(({href}) => href)).toEqual(["https://atcoder.jp/contests/abc300/editorial/3", "https://atcoder.jp/contests/abc300/editorial/4"]);

	// ほかのサイトへのリンクは、新しいタブで開く
	const links = [...document.querySelectorAll<HTMLAnchorElement>(".problem[open] a")];
	expect(links.filter(({target}) => target === "_blank").map(({textContent}) => textContent)).toEqual(links.filter(({href}) => href.startsWith("https://atcoder.jp/")).map(({textContent}) => textContent));

});

/** 閉じたままでも見える、行ごとのラベル。 */
const shownLabels = (): readonly (readonly string[])[] => [...document.querySelectorAll(".heading .labels")].map(row => [...row.children].map(({textContent}) => textContent));

test("「ラベルを表示」を切り替えても、並べた行、開いた行、件数の欄はそのままにし、戻すとラベルを伏せ直す", async () => {
	await open("#label=union-find&label=graph");
	const rows = [...document.querySelectorAll<HTMLDetailsElement>("details.problem")];
	const counts = [...document.querySelectorAll(".tree .count")].map(({firstChild}) => firstChild);
	const reveal = document.querySelector<HTMLInputElement>(".reveal input")!;
	openRow(rows[0]!);
	cover().click();
	reveal.click();
	expect(shownLabels()).toEqual([["木 DP", "Union-Find"], ["Union-Find", "最小共通祖先"]]);
	expect(trails()).toEqual(["グラフ›木›木 DP", "Union-Find"]);
	expect(document.querySelectorAll(".body")).toHaveLength(1);
	openRow(rows[1]!);
	expect(trails()).toHaveLength(4);
	expect(document.querySelector(".label-trail button")).toBeNull();

	reveal.click();
	expect(shownLabels()).toEqual([]);
	expect(trails().slice(0, 2)).toEqual(["グラフ›■›■", "Union-Find"]);
	expect(document.querySelectorAll(".solutions .label-trail button").length).toBeGreaterThan(2);
	expect([...document.querySelectorAll<HTMLDetailsElement>("details.problem")]).toEqual(rows);
	expect(rows.map(({open}) => open)).toEqual([true, true]);
	expect([...document.querySelectorAll(".tree .count")].every(({firstChild}, i) => firstChild === counts[i])).toBeTrue();
});

test("「ラベルを表示」を選んだ後に足した行にも、ラベルを出す", async () => {
	await open("", manyProblems(51, true));
	document.querySelector<HTMLInputElement>(".reveal input")!.click();
	document.querySelector<HTMLElement>(".more")!.click();
	expect(shownLabels()).toEqual(Array.from({length: 51}, () => ["最小共通祖先"]));
	document.querySelector<HTMLInputElement>(".reveal input")!.click();
	expect(shownLabels()).toEqual([]);
});

test("見えているラベルの名前から、ほかの条件を残したまま検索条件に加えられる", async () => {
	const links = (): readonly (readonly [string, string])[] => [...document.querySelectorAll<HTMLAnchorElement>(".label-trail a")].map(({textContent, hash}) => [textContent, hash]);
	await open("#label=union-find&q=abc300");
	openRow(document.querySelectorAll<HTMLDetailsElement>("details.problem")[1]!);
	expect(links()).toEqual([["動的計画法", "#label=union-find&label=dp&q=abc300"]]);
	cover().click();
	expect(links()[1]).toEqual(["木とグラフの DP", "#label=union-find&label=graph-dp&q=abc300"]);
	await GlobalRegistrator.unregister();

	// 選んだラベルより広いラベルを加えると条件が広がるので、加えられないようにする
	const problem = problemOf("300 C", {title: "Cross", solutions: [solution(["tree-dp"]), solution(["lca"])]});
	await open("#label=tree-dp", new Response(JSON.stringify({...DATA, problems: [problem]})));
	openRow(document.querySelector("details.problem")!);
	document.querySelector<HTMLElement>(".open-all")!.click();
	expect(trails()).toEqual(["木 DP", "グラフ›木›最小共通祖先"]);
	expect(links()).toEqual([["最小共通祖先", "#label=tree-dp&label=lca"]]);
});

test("コンテストの種類が2つ以上あれば、種類で絞り込める", async () => {
	await open();
	expect(textsOf(".filters legend")).toEqual(["難易度", "問題", "回", "AC"]);
	await GlobalRegistrator.unregister();

	const shared = problemOf("042 C", {id: "arc058_a", title: "Shared", also: [{contest: "arc058", letter: "C"}]});
	await open("", new Response(JSON.stringify({...DATA, series: SERIES, problems: [shared, ...DATA.problems]})));
	expect(textsOf(".filters legend")).toEqual(["難易度", "コンテスト", "問題", "回", "AC"]);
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
	expect(statusText()).toBe("当てはまる問題がありません。");
	await GlobalRegistrator.unregister();
	await open("", new Response("", {status: 500}));
	expect(statusText()).toBe("問題を読み込めませんでした。（HTTP 500）");
});

test("ICPC の問題では、AOJ と審判団の講評へのリンクを出す", async () => {
	const series = [...ABC_ONLY, {id: "icpc-domestic", name: "ICPC 国内予選", short: "ICPC", site: "icpc"}];
	const problems = [problemOf("icpc-domestic2013 A", {id: "1186", title: "Old", solutions: [solution(["lca"])]}), problemOf("icpc-domestic2025 A", {id: "1681", title: "New", solutions: [solution(["lca"], "commentary")]})];
	await open("#contest=icpc-domestic", new Response(JSON.stringify({...DATA, series, problems: [...problems, ...DATA.problems]})));
	expect(textsOf(".problem .name span")).toEqual(["ICPC2025 A", "ICPC2013 A"]);
	expect([...document.querySelectorAll<HTMLInputElement>(".range input")].map(({placeholder}) => placeholder)).toEqual(["2013", "2025"]);
	document.querySelectorAll<HTMLDetailsElement>("details.problem").forEach(openRow);
	expect(textsOf(".source")).toEqual(["講評（New）"]);
	expect(textsOf(".note summary")).toEqual(["AI による解法（Old）"]);
	expect(textsOf(".links")).toEqual(["問題（New）審判団の講評（New）似た問題（New）", "問題（Old）似た問題（Old）"]);
	expect(document.querySelector<HTMLAnchorElement>(".problem .title a")!.href).toBe("https://onlinejudge.u-aizu.ac.jp/problems/1681");
});

test("解説に無い解法の説明は閉じておき、ラベルをすべて表示しても開かない", async () => {
	const own = {...solution(["lca"]), by: "author", note: "親をたどる。O(N)"} as const;
	await open("", Response.json({...DATA, problems: [problemOf("300 C", {title: "Cross", solutions: [own, solution(["tree-dp"])]})]}));
	openRow(document.querySelector("details.problem")!);
	const notes = [...document.querySelectorAll<HTMLDetailsElement>(".note")];
	expect(textsOf(".note summary")).toEqual(["サイト作者の解法（Cross）", "AI による解法（Cross）"]);
	expect(textsOf(".note p")).toEqual(["親をたどる。O(N)", "説明"]);
	document.querySelector<HTMLElement>(".open-all")!.click();
	expect(notes.map(({open}) => open)).toEqual([false, false]);
});

test("似た問題を探し、並べ方を変え、やめる", async () => {
	const near = problemOf("301 B", {title: "Near", solutions: [solution(["lca"])]});
	await open("#similar=abc300_c", new Response(JSON.stringify({...DATA, problems: [...DATA.problems, near]})));
	const order = document.querySelector<HTMLSelectElement>(".view select")!;
	const orders = (): readonly string[] => [...order.options].map(({textContent}) => textContent);
	expect(titles()).toEqual(["Near"]);
	expect(textsOf(".selection button")).toEqual(["ABC300 C に似た問題"]);
	expect([order.value, ...orders()]).toEqual(["near", "近い順", "新しい順", "古い順", "やさしい順", "難しい順"]);
	openRow(document.querySelector("details.problem")!);
	expect([...document.querySelectorAll<HTMLAnchorElement>(".links a")].at(-1)!.hash).toBe("#similar=abc301_b");

	document.querySelector<HTMLElement>(".selection button")!.click();
	expect(statusText()).toBe("4問");
	expect([order.value, ...orders()]).toEqual(["new", "新しい順", "古い順", "やさしい順", "難しい順"]);
});

test("ID を入れると AC した問題に印を付け、AC していない問題だけに絞り込める", async () => {
	await open();
	expect(document.querySelector<HTMLElement>(".filters fieldset:last-child")!.hidden).toBeTrue();
	const requests = enterUser("someone", Response.json([
		{id: 1, epoch_second: 10, problem_id: "abc300_c", contest_id: "abc300", result: "AC", user_id: "someone"},
		{id: 2, epoch_second: 20, problem_id: "abc300_f", contest_id: "abc300", result: "WA", user_id: "someone"},
	]));
	await Bun.sleep(20);
	expect(requests).toEqual(["https://kenkoooo.com/atcoder/atcoder-api/v3/user/submissions?user=someone&from_second=0"]);
	expect(document.querySelector(".account p")!.textContent).toBe("AtCoder の3問のうち1問を AC");
	expect(textsOf(".problem .solved")).toEqual(["AC"]);
	expect(labelRow("グラフ").querySelector(".count")!.textContent).toBe("1 / 2");

	const [unsolved] = document.querySelectorAll<HTMLInputElement>(".filters fieldset:last-child input");
	unsolved!.click();
	expect(titles()).toEqual(["Overall Winner", "More Holidays"]);
	// 絞り込んでも、解いた数は数え続ける
	expect(labelRow("グラフ").querySelector(".count")!.textContent).toBe("1 / 2");

	document.querySelector<HTMLElement>(".account .clear")!.click();
	expect(titles()).toHaveLength(3);
	expect(document.querySelector<HTMLInputElement>(".account input")!.value).toBe("");
	expect(localStorage.getItem("problem-atlas:user")).toBeNull();
});

test("ICPC の問題には、自分で AC の印を付けて残せる", async () => {
	const icpc: LabelData = {
		series: [{id: "icpc", name: "ICPC", site: "icpc"}],
		labels: LABELS,
		problems: [problemOf("icpc2024 A", {id: "1680", solutions: [solution(["lca"])]}), problemOf("icpc2024 B", {id: "1681", solutions: [solution(["lca"])]})],
	};
	await open("", Response.json(icpc));
	const box = document.querySelector<HTMLInputElement>(".problem .solved input")!;
	box.click();
	expect(box.isConnected).toBeTrue();
	expect(labelRow("最小共通祖先").querySelector(".count")!.textContent).toBe("1 / 2");
	expect(localStorage.getItem("problem-atlas:reported:1")).toMatch(/^\["168[01]"\]$/);
	box.click();
	expect(labelRow("最小共通祖先").querySelector(".count")!.textContent).toBe("2");
	expect(localStorage.getItem("problem-atlas:reported:1")).toBe("[]");
});

test("一度読んだ人は、すぐに表示する。別の人を最後まで読めなければ、そこまでの記録を残す", async () => {
	await open();
	const page = (user: string, count: number, problem: string): Response => Response.json(Array.from({length: count}, (_, id) => ({id, epoch_second: id + 1, problem_id: problem, contest_id: "abc300", result: "AC", user_id: user})));
	const solved = (): readonly string[] => [...document.querySelectorAll(".problem:has(.solved) .title a")].map(({textContent}) => textContent);
	const loading = document.querySelector<HTMLElement>(".account .loading")!;
	enterUser("first", page("first", 1, "abc300_c"));
	await Bun.sleep(20);
	expect(solved()).toEqual(["Cross"]);

	enterUser("second", page("second", 500, "abc300_f"), new Response("", {status: 503}));
	// 提出が見つかるまでは、前の人の印を残す
	expect(solved()).toEqual(["Cross"]);
	expect(document.querySelector(".account p")!.textContent).toBe("second さんの提出を読んでいます…");
	expect(localStorage.getItem("problem-atlas:user")).toBe("first");
	await Bun.sleep(1200);
	expect(solved()).toEqual(["More Holidays"]);
	expect(localStorage.getItem("problem-atlas:user")).toBe("second");
	expect([loading.hidden, loading.textContent]).toEqual([false, "0%"]);
	await Bun.sleep(1200);
	expect(loading.hidden).toBeTrue();
	expect(solved()).toEqual(["More Holidays"]);
	expect(document.querySelector(".account p")!.textContent).toStartWith("AtCoder Problems が混み合っている");

	// 大文字と小文字が違っても同じ人とみなし、欄を正しい表記にする
	enterUser("First");
	expect(solved()).toEqual(["Cross"]);
	expect(document.querySelector<HTMLInputElement>(".account input")!.value).toBe("first");
	document.querySelector<HTMLElement>(".account input")!.click();
	expect(textsOf(".suggestions .user")).toEqual(["first", "second"]);
	for (let i = 0; i < 2; i++) document.querySelector<HTMLElement>(".suggestions .remove")!.click();
	expect(textsOf(".suggestions .user")).toEqual([]);
	document.querySelector<HTMLElement>(".account .clear")!.click();
	// 履歴と表示を消した後も、読んだ提出は残す
	expect(Object.keys(localStorage).filter(key => key.startsWith("atcoder-submissions:"))).toHaveLength(2);
});

test("使えない文字が入っているか、提出が見つからないか、読めなければ、前の人の表示を残す", async () => {
	await open();
	enterUser("first", Response.json([{id: 1, epoch_second: 10, problem_id: "abc300_c", contest_id: "abc300", result: "AC", user_id: "first"}]));
	await Bun.sleep(20);
	const state = (): readonly unknown[] => [document.querySelector(".account p")!.textContent, textsOf(".problem .solved"), localStorage.getItem("problem-atlas:user")];
	expect(enterUser("some one")).toEqual([]);
	expect(state()).toEqual(["AtCoder の ID ではありません。", ["AC"], "first"]);

	enterUser("nobody", Response.json([]));
	await Bun.sleep(1200);
	expect(state()).toEqual(["提出が見つかりませんでした。ID を確かめてください。", ["AC"], "first"]);

	enterUser("second", new Response("", {status: 503}));
	await Bun.sleep(1200);
	expect(state()).toEqual([expect.stringMatching(/^AtCoder Problems が混み合っている/), ["AC"], "first"]);
	document.querySelector<HTMLElement>(".account input")!.click();
	document.querySelector<HTMLInputElement>(".account input")!.value = "";
	document.querySelector(".account input")!.dispatchEvent(new Event("input", {bubbles: true}));
	expect(textsOf(".suggestions .user")).toEqual(["first"]);
});

test("読んでいる途中で使えない文字を入れると、読むのをやめて、知らせを残す", async () => {
	await open();
	enterUser("someone", Response.json([{id: 1, epoch_second: 10, problem_id: "abc300_c", contest_id: "abc300", result: "AC", user_id: "someone"}]));
	enterUser("some one");
	await Bun.sleep(20);
	expect(document.querySelector(".account p")!.textContent).toBe("AtCoder の ID ではありません。");
	expect(textsOf(".problem .solved")).toEqual([]);
});

test("途中で ID を消すと、そこまでに読めた記録を表示しない", async () => {
	await open();
	const page = Array.from({length: 500}, (_, id) => ({id, epoch_second: id + 1, problem_id: "abc300_f", contest_id: "abc300", result: "AC", user_id: "someone"}));
	enterUser("someone", Response.json(page), new Response("", {status: 503}));
	await Bun.sleep(1200);
	document.querySelector<HTMLElement>(".account .clear")!.click();
	await Bun.sleep(1200);
	expect(textsOf(".problem .solved")).toEqual([]);
	expect(document.querySelector(".account p")!.textContent).toBe("");
});

test("Enter を押さなくても、欄を離れると読み始める。履歴の候補へ移っただけなら、まだ読まない", async () => {
	await open();
	const requests = enterUser("first", Response.json([]));
	await Bun.sleep(20);
	const input = document.querySelector<HTMLInputElement>(".account input")!;
	const leave = (relatedTarget: Element | null): boolean => input.dispatchEvent(new FocusEvent("focusout", {bubbles: true, relatedTarget}));
	const message = document.querySelector(".account p")!;
	leave(null);
	expect([requests.length, message.textContent]).toEqual([1, "提出が見つかりませんでした。ID を確かめてください。"]);
	input.value = "second";
	leave(document.querySelector(".suggestions"));
	expect(message.textContent).toBe("提出が見つかりませんでした。ID を確かめてください。");
	leave(null);
	expect(message.textContent).toBe("second さんの提出を読んでいます…");
});

/** 同じ形の問題を count 問並べた応答。 */
const manyProblems = (count: number, solved: boolean): Response => Response.json({...DATA, problems: Array.from({length: count}, (_, i) => problemOf(`${100 + i} C`, solved ? {solutions: [solution(["lca"])]} : {}))});

test("続きを表示すると、足した最初の問題に移る。開けない問題では、題名のリンクに移る", async () => {
	for (const hasLabels of [true, false]) {
		await open("", manyProblems(51, hasLabels));
		const more = document.querySelector<HTMLButtonElement>(".more")!;
		more.focus();
		more.click();
		const row = document.querySelectorAll(".problem")[50]!;
		expect(document.activeElement).toBe(row.querySelector(hasLabels ? "summary" : ".title a"));
		if (hasLabels) await GlobalRegistrator.unregister();
	}
});

test("めくり終えるか、すべて表示すると、新しく見せた名前に移る", async () => {
	await open("#label=union-find&label=graph");
	openRow(document.querySelector("details.problem")!);
	for (let i = 0; i < 2; i++) {
		cover().focus();
		cover().click();
	}
	expect(document.activeElement!.textContent).toBe("木 DP");

	const second = document.querySelectorAll<HTMLDetailsElement>("details.problem")[1]!;
	openRow(second);
	const all = second.querySelector<HTMLButtonElement>(".open-all")!;
	const hidden = second.querySelector(".label-trail:has(button)")!;
	all.focus();
	all.click();
	expect(document.activeElement).toBe(hidden.querySelector(".turned"));
});

test("ラベルを外すと残ったラベルに移り、最後の1つを外すと件数の知らせに移る", async () => {
	await open("#label=union-find&label=lca");
	const first = (): HTMLElement => document.querySelector<HTMLElement>(".selection button")!;
	first().focus();
	first().click();
	expect(document.activeElement).toBe(first());
	first().click();
	expect(document.activeElement).toBe(document.querySelector(".status-bar .status"));
});

test("条件ではない # の後ろでは、今の条件を消さない", async () => {
	await open("#q=Cross");
	const moved = new Promise(resolve => addEventListener("hashchange", resolve, {once: true}));
	location.hash = "#main";
	await moved;
	expect(titles()).toHaveLength(1);
});

test("ラベルの検索で、0件になったことと、0件ではなくなったことを1回ずつ知らせる", async () => {
	await open();
	const input = document.querySelector<HTMLInputElement>(".picker input[type=search]")!;
	const notice = document.querySelector(".picker [role=status]")!;
	const seen = ["グラフ", "zzz", "zzzz", "グラフ", ""].map(text => {
		input.value = text;
		input.dispatchEvent(new Event("input"));
		return [notice.textContent, notice.className];
	});
	const none = ["当てはまるラベルがありません。", "nothing"];
	const some = ["当てはまるラベルがあります。", "for-reader"];
	expect(seen).toEqual([["", "for-reader"], none, none, some, some]);
});
