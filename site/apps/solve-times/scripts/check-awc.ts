// 計算で求めている AWC の時刻と問題の記号を、AtCoder Problems の一覧と比べる。
// 違いがあれば、一覧を表示して終了コード 1 で終わる。通信が要るので、テストには入れず、公開の前に動かす。
import {sleep} from "@cp-tools/shared";
import {weekdayContests} from "../domain/awc";
import {contestKind, problemLetter} from "../domain/contest";

type ListedContest = {readonly id: string; readonly start_epoch_second: number; readonly duration_second: number};
type ListedProblem = {readonly contest_id: string; readonly problem_id: string; readonly problem_index: string};

async function read<T>(name: string): Promise<readonly T[]> {
	const response = await fetch(`https://kenkoooo.com/atcoder/resources/${name}`);
	if (!response.ok) throw new Error(`Failed to read ${name}: ${response.status}`);
	return await response.json() as readonly T[];
}

const timeOf = (seconds: number): string => new Date(seconds * 1000).toLocaleString("ja-JP", {timeZone: "Asia/Tokyo"});

const contests = (await read<ListedContest>("contests.json")).filter(({id}) => contestKind(id) === "AWC");
// 続けてリクエストするときは、1秒より長く空ける
await sleep(1100);
const problems = (await read<ListedProblem>("contest-problem.json")).filter(({contest_id: id}) => contestKind(id) !== null);

// 比べるものが無いと、違いが0件になる
if (contests.length === 0 || !problems.some(({contest_id: id}) => contestKind(id) === "AWC")) throw new Error("No AWC contests or problems were found");

const listed = new Map(contests.map(({id, start_epoch_second: start, duration_second: duration}) => [id, {start, end: start + duration}]));
const until = Math.max(...[...listed.values()].map(({end}) => end));
const computed = new Map(weekdayContests(until).map(({id, start, end}) => [id, {start, end}]));
const differences = [...new Set([...listed.keys(), ...computed.keys()])].toSorted().flatMap(id => {
	const [expected, actual] = [listed.get(id), computed.get(id)];
	if (expected?.start === actual?.start && expected?.end === actual?.end) return [];
	const describe = (time: typeof expected): string => time ? `${timeOf(time.start)}〜${timeOf(time.end)}` : "なし";
	return [`${id}: 一覧は ${describe(expected)}、計算は ${describe(actual)}`];
});
const letters = problems.flatMap(({contest_id: contest, problem_id: problem, problem_index: index}) => {
	// ABC の8問目は、時期によって H と Ex の2通りの名前がある
	const expected = index === "Ex" ? "H" : index;
	return problemLetter(problem) === expected ? [] : [`${contest} の ${problem}: 一覧は ${expected}、計算は ${problemLetter(problem)}`];
});

for (const line of [...differences, ...letters]) console.error(`違い  ${line}`);
console.log(`AWC ${listed.size}回の時刻と、${problems.length}問の記号を比べた。違い ${differences.length + letters.length}件。`);
process.exit(differences.length + letters.length > 0 ? 1 : 0);
