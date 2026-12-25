// ABC の問題の一覧を AtCoder Problems に合わせる。題名と難易度を直し、新しい回の問題を足す。足した問題には、ラベルが付いていない。
// 通信が要るので、テストには入れず、新しい回にラベルを付ける前に動かす。
import {sleep} from "@cp-tools/shared";
import {readLabels, readProblems} from "../domain/data-reader";
import {mergeProblems, type ProblemList} from "../domain/problem-list";

const DATA = `${import.meta.dir}/../data`;
const PROBLEMS = `${DATA}/problems.jsonl`;

/** 続けて要求するときは、1秒より長く空ける。 */
async function read<T>(name: string): Promise<T> {
	await sleep(1100);
	const response = await fetch(`https://kenkoooo.com/atcoder/resources/${name}`);
	if (!response.ok) throw new Error(`Failed to read ${name}: ${response.status}`);
	return await response.json() as T;
}

const current = readProblems(await Bun.file(PROBLEMS).text(), readLabels(Bun.YAML.parse(await Bun.file(`${DATA}/labels.yaml`).text())));
const merged = mergeProblems(current, {
	pairs: await read<ProblemList["pairs"]>("contest-problem.json"),
	names: await read<ProblemList["names"]>("problems.json"),
	models: await read<ProblemList["models"]>("problem-models.json"),
});
await Bun.write(PROBLEMS, merged.map(problem => `${JSON.stringify(problem)}\n`).join(""));

const waiting = merged.filter(({solutions}) => solutions.length === 0);
console.log(`${merged.length}問（${merged.length - current.length}問を足した）。ラベルの無い問題は${waiting.length}問：${waiting.slice(-20).map(({contest, letter}) => `${contest} ${letter}`).join("、")}`);
