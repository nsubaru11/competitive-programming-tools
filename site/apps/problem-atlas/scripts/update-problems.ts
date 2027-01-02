// 問題の一覧を、対応範囲（contests.yaml）と、AtCoder Problems と AOJ の一覧に合わせる。足した問題には、ラベルが付いていない。
// 通信が要るので、テストには入れず、新しい回にラベルを付ける前と、対応範囲を変えたときに動かす。
import {sleep} from "@cp-tools/shared";
import {readSeries} from "../domain/data-reader";
import {icpcList, type AojContests} from "../domain/icpc";
import type {Problem} from "../domain/problem";
import {mergeProblems, type ProblemList} from "../domain/problem-list";

const DATA = `${import.meta.dir}/../data`;
const PROBLEMS = `${DATA}/problems.jsonl`;

/** 続けて要求するときは、1秒より長く空ける。 */
async function read<T>(url: string): Promise<T> {
	await sleep(1100);
	const response = await fetch(url);
	if (!response.ok) throw new Error(`Failed to read ${url}: ${response.status}`);
	return await response.json() as T;
}

const readAtCoder = <T>(name: string): Promise<T> => read(`https://kenkoooo.com/atcoder/resources/${name}`);

// 範囲を狭めた後は、範囲の外の問題も残っているので、サイトを作るときの検査は通さずに読む
const current = (await Bun.file(PROBLEMS).text()).split("\n").filter(line => line !== "").map(line => JSON.parse(line) as Problem);
const series = readSeries(Bun.YAML.parse(await Bun.file(`${DATA}/contests.yaml`).text()));
const lists: ProblemList[] = [{
	contests: await readAtCoder<ProblemList["contests"]>("contests.json"),
	pairs: await readAtCoder<ProblemList["pairs"]>("contest-problem.json"),
	names: await readAtCoder<ProblemList["names"]>("problems.json"),
	models: await readAtCoder<ProblemList["models"]>("problem-models.json"),
}];
for (const {id, site} of series) {
	if (site !== "icpc") continue;
	const {contests} = await read<{readonly contests: AojContests}>("https://onlinejudge.u-aizu.ac.jp/api/challenges/cl/ICPC/Prelim");
	lists.push(icpcList(id, contests, new Map(current.map(({id, title}) => [id, title]))));
}
const merged = mergeProblems(current, series, {
	contests: lists.flatMap(({contests}) => contests),
	pairs: lists.flatMap(({pairs}) => pairs),
	names: lists.flatMap(({names}) => names),
	models: Object.assign({}, ...lists.map(({models}) => models)),
});
await Bun.write(PROBLEMS, merged.map(problem => `${JSON.stringify(problem)}\n`).join(""));

const ids = new Set(merged.map(({id}) => id));
const removed = current.filter(({id}) => !ids.has(id)).length;
const waiting = merged.filter(({solutions}) => solutions.length === 0);
console.log(`${merged.length}問（${merged.length - current.length + removed}問を足し、${removed}問を除いた）。ラベルの無い問題は${waiting.length}問：${waiting.slice(-20).map(({contest, letter}) => `${contest} ${letter}`).join("、")}`);
