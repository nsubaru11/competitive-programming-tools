import {createHistoryCache, createProblemsReader, createRecentUsers, openStorage} from "@cp-tools/shared/site";
import {createSolvedStore} from "./adapters/solved-store";
import {withoutSimilar, type Conditions} from "./domain/conditions";
import type {LabelData} from "./domain/data-reader";
import {createLabelTree} from "./domain/label";
import {scopeOf} from "./domain/scope";
import {countLabels, entriesOf, filterByState, search, type Entry} from "./domain/search";
import {siteOf} from "./domain/site";
import {createSolved} from "./solved";
import {h, keepFocus} from "./ui/dom";
import {createFilters} from "./ui/filters";
import {createLabelPicker} from "./ui/label-picker";
import {conditionsFrom, hashOf} from "./ui/location";
import {createProblemList} from "./ui/problem-list";
import {createSelection} from "./ui/selection";
import {createStatusBar} from "./ui/status-bar";

/** 入力が止まってから、URL を書き換えるまでの時間（ミリ秒）。Safari は、短い間に何度も書き換えるとエラーにする。 */
const URL_DELAY = 300;

const app = document.querySelector("#app")!;
const notice = h("p", {class: "status", role: "status"}, "問題を読み込んでいます…");

/** サイトを作るときに data.ts が用意したデータを読む。URL は、このスクリプトを読み込む要素に書いてある。 */
async function loadData(): Promise<LabelData> {
	const response = await fetch(document.querySelector<HTMLScriptElement>("script[data-json]")!.dataset.json!);
	if (!response.ok) throw new Error(`HTTP ${response.status}`);
	return await response.json() as LabelData;
}

function showError(text: string, error: unknown): void {
	notice.textContent = `${text}（${error instanceof Error ? error.message : String(error)}）`;
	notice.classList.add("error");
}

/** 読み込んだデータで、検索できるようにする。 */
function start({series, labels, problems}: LabelData): void {
	const tree = createLabelTree(labels);
	const entries = entriesOf(problems, series, tree);
	const scope = scopeOf(entries, series);
	let conditions = conditionsFrom(location.hash, tree, scope);
	let timer = 0;

	const change = (changes: Partial<Conditions>): void => {
		conditions = {...conditions, ...changes};
		render();
		clearTimeout(timer);
		timer = setTimeout(() => history.replaceState(null, "", hashOf(conditions) || location.pathname), URL_DELAY);
	};
	const remove = (id: string): void => change({labels: conditions.labels.filter(other => other !== id)});
	const picker = createLabelPicker(tree, (id, isSelected) => isSelected ? change({labels: tree.add(conditions.labels, id)}) : remove(id));
	const selection = createSelection(tree, scope, remove, () => change(withoutSimilar(conditions)));
	const filters = createFilters(scope, change);
	const statusBar = createStatusBar(order => change({order}), () => list.reveal(statusBar.isRevealed));
	const list = createProblemList();
	const storage = openStorage("problem-atlas");
	const histories = createHistoryCache(storage);
	const solved = createSolved({
		reader: createProblemsReader(),
		histories,
		recent: createRecentUsers(storage, histories),
		store: createSolvedStore(storage),
		readable: new Set(entries.filter(({places}) => !siteOf(places[0]!.contest.series).isSelfReported).map(({problem}) => problem.id)),
		onChange: () => render(),
	});
	/** AC したかどうかのほかの条件に合う問題。 */
	let matched: readonly Entry[] = [];
	/** matched の、ラベルごとの問題の数。 */
	let counts: ReadonlyMap<string, number> = new Map();

	/** 件数と欄だけを書き直す。印を付けたときに、開いた行や並べた行を閉じないように、一覧はそのままにする。 */
	const renderCounts = (): void => {
		filters.update(conditions, solved.hasAny);
		picker.update(conditions.labels, counts, solved.hasAny ? countLabels(matched.filter(({problem}) => solved.ids.has(problem.id))) : null);
	};
	const report = (id: string, isSolved: boolean): void => {
		solved.report(id, isSolved);
		renderCounts();
	};
	const draw = (): void => {
		const candidates = search(entries, conditions);
		const found = filterByState(candidates, conditions.states, solved.ids);
		matched = [...candidates.together, ...candidates.apart];
		counts = countLabels(matched);
		renderCounts();
		selection.update(conditions);
		statusBar.update(conditions, found.together.length + found.apart.length);
		list.show(found, {tree, selected: conditions.labels, hrefOf: labels => hashOf({...conditions, labels}) || "#", isRevealed: statusBar.isRevealed, isSolved: id => solved.ids.has(id), onReport: report});
	};
	const render = (): void => keepFocus(statusBar.status, draw);
	const results = h("div", {class: "results"}, solved.element, filters.element, selection.element, statusBar.element, list.element);

	addEventListener("hashchange", () => {
		// 見出しへのリンクのように、条件ではないものでは、今の条件を消さない
		if (location.hash !== "" && !location.hash.includes("=")) return;
		clearTimeout(timer);
		conditions = conditionsFrom(location.hash, tree, scope);
		render();
		// 下のほうのリンクで条件を変えたときも、結果の先頭から見えるようにする
		if (results.getBoundingClientRect().top < 0) results.scrollIntoView();
	});
	app.replaceChildren(picker.element, results);
	render();
	solved.start();
}

app.replaceChildren(notice);
const data = await loadData().catch((error: unknown) => {
	showError("問題を読み込めませんでした。", error);
	return null;
});
try {
	if (data) start(data);
} catch (error) {
	app.replaceChildren(notice);
	showError("検索の画面を表示できませんでした。再読み込みしても続くときは、GitHub の Issue で知らせてください。", error);
	// 読み込みの失敗と違って不具合なので、調べられるように、スタックを console に残す
	throw error;
}
