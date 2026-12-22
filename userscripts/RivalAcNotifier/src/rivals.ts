import type {Participant, Task, TaskResult} from "./standings";

/** 相手が1つの問題を AC したこと。 */
export type Solve = TaskResult & {
	/** 相手の名前。レートで作った相手では、画面に出す名前。 */
	readonly user: string;
	readonly task: Task;
};

/** これより少ない人数からは、レートの相手を作らない。 */
const MIN_PEERS = 10;

/** レートで作った相手の名前。空白を含むので、AtCoder のユーザー名とは重ならない。 */
export function peerName(rating: number): string {
	return `レート ${rating} の相手`;
}

/**
 * レートの近い参加者から、仮想の相手を1人作る。半数が AC した時刻を、その相手の AC の時刻とする。
 * AC した人が半数に満たない問題は、解けなかったことにする。参加者が少なければ null。
 */
export function createPeer(rating: number, peers: readonly Participant[], tasks: readonly Task[]): Participant | null {
	if (peers.length < MIN_PEERS) return null;
	const half = Math.ceil(peers.length / 2);
	const solved = tasks.flatMap(({id}) => {
		const times = peers.flatMap(({solved: {[id]: result}}) => (result ? [result.elapsedMs] : [])).sort((a, b) => a - b);
		const elapsedMs = times[half - 1];
		return elapsedMs === undefined ? [] : [[id, {elapsedMs, penalty: 0}] as const];
	});
	return {name: peerName(rating), submitted: true, solved: Object.fromEntries(solved)};
}

/** 本番とバーチャルの両方に参加した人は、本番の結果を使う。登録だけして提出しなかった人は、参加したとみなさない。 */
export function preferOfficial(official: readonly Participant[], virtual: readonly Participant[]): readonly Participant[] {
	const entered = official.filter(({submitted}) => submitted);
	const names = new Set(entered.map(({name}) => name));
	return [...entered, ...virtual.filter(({name}) => !names.has(name))];
}

/** 経過時間までの AC を、早い順に並べる。 */
export function solvesUntil(elapsedMs: number, people: readonly Participant[], tasks: readonly Task[]): readonly Solve[] {
	return people.flatMap(({name, solved}) => tasks.flatMap(task => {
		const result = solved[task.id];
		return result && result.elapsedMs <= elapsedMs ? [{...result, user: name, task}] : [];
	})).sort((a, b) => a.elapsedMs - b.elapsedMs);
}

/** 通知済みかを記憶するためのキー。 */
export function solveKey({user, task}: Solve): string {
	return `${user}/${task.id}`;
}

/** 画面内の通知1つ分。 */
export type Message = {
	readonly title: string;
	readonly detail: string;
	/** 1つの問題の通知なら、その問題の ID。 */
	readonly taskId?: string;
	/** まとめた通知の全件。1行に1件ずつ並べる。 */
	readonly lines?: readonly string[];
};

/** 一度に出す通知がこれより多いときは、1つにまとめる。 */
const MAX_SEPARATE = 3;
/** デスクトップ通知に並べる行の上限。長い本文は OS が途中で切る。 */
const MAX_DESKTOP_LINES = 4;

/** 順位表と同じ `分:秒` で表す。 */
export function formatElapsed(elapsedMs: number): string {
	const seconds = Math.floor(elapsedMs / 1000);
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function titleOf({user, task}: Solve): string {
	return `${user} が ${task.label} を AC`;
}

function resultOf({elapsedMs, penalty}: Solve): string {
	return [formatElapsed(elapsedMs), ...(penalty > 0 ? [`ペナルティ ${penalty}`] : [])].join("・");
}

function lineOf(solve: Solve): string {
	return `${titleOf(solve)}（${resultOf(solve)}）`;
}

function summaryTitle(solves: readonly Solve[]): string {
	return `${solves.length} 件の AC`;
}

/** 画面内の通知。少なければ1件ずつ、多ければ1つにまとめる。 */
export function pageMessages(solves: readonly Solve[]): readonly Message[] {
	if (solves.length > MAX_SEPARATE) {
		const users = [...new Set(solves.map(({user}) => user))];
		return [{title: summaryTitle(solves), detail: users.join("、"), lines: solves.map(lineOf)}];
	}
	return solves.map(solve => ({title: titleOf(solve), detail: `${solve.task.name}・${resultOf(solve)}`, taskId: solve.task.id}));
}

/** デスクトップ通知。並ぶと邪魔になるので、何件でも1つにまとめる。無ければ null。 */
export function desktopMessage(solves: readonly Solve[]): Message | null {
	const [first] = pageMessages(solves);
	if (!first || solves.length === 1) return first ?? null;
	const rest = solves.length - MAX_DESKTOP_LINES;
	const lines = solves.slice(0, MAX_DESKTOP_LINES).map(lineOf);
	return {title: summaryTitle(solves), detail: [...lines, ...(rest > 0 ? [`ほか ${rest} 件`] : [])].join("\n")};
}
