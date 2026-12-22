import type {Participant, PeerRange, Task, TaskResult} from "./standings";

/** レートの近い人たちのうち AC した人の割合の段階。4分の1ごとに分ける。 */
export const STAGES = [1, 2, 3] as const;
export type Stage = typeof STAGES[number];
export const STAGE_NAMES: Readonly<Record<Stage, string>> = {1: "1/4", 2: "半数", 3: "3/4"};

/** 相手が1つの問題を AC したこと。 */
export type Solve = TaskResult & {
	/** 相手の名前。レートの近い人たちでは「レート1200±100」。 */
	readonly user: string;
	readonly task: Task;
	/** レートの近い人たちが届いた段階。1人の AC なら無い。 */
	readonly stage?: Stage;
};

/** レートの近い参加者の集まり。1人ずつの結果ではなく、人数と時刻だけを持つ。 */
export type PeerGroup = {
	readonly size: number;
	/** 問題の ID ごとの、AC までの時間。早い順。 */
	readonly times: Readonly<Record<string, readonly number[]>>;
};

/** これより少ない人数からは、レートの相手を作らない。 */
const MIN_PEERS = 10;

/** レートの近い参加者をまとめる。少なければ null。 */
export function createPeerGroup(peers: readonly Participant[], tasks: readonly Task[]): PeerGroup | null {
	if (peers.length < MIN_PEERS) return null;
	const timesOf = (id: string): number[] => {
		return peers.flatMap(({solved: {[id]: result}}) => (result ? [result.elapsedMs] : [])).sort((a, b) => a - b);
	};
	return {size: peers.length, times: Object.fromEntries(tasks.map(({id}) => [id, timesOf(id)]))};
}

/** 通知とメーターに出す、レートの近い人たちの名前。 */
export function peerNameOf({rating, gap}: PeerRange): string {
	return `レート${rating}±${gap}`;
}

/** 段階に届く人数。 */
function countFor(stage: Stage, size: number): number {
	return Math.ceil(size * stage / 4);
}

/** AC した人数から、いまの段階を決める。1/4 に届いていなければ 0。 */
export function stageOf(solved: number, size: number): Stage | 0 {
	return STAGES.findLast(stage => solved >= countFor(stage, size)) ?? 0;
}

/** レートの近い人たちが段階に届いた時刻を、1回の AC とする。届いていない段階は含めない。 */
export function peerSolves(range: PeerRange, {size, times}: PeerGroup, tasks: readonly Task[]): readonly Solve[] {
	return tasks.flatMap(task => STAGES.flatMap(stage => {
		const elapsedMs = times[task.id]?.[countFor(stage, size) - 1];
		// 名前は日本語を含むので、AtCoder のユーザー名とは重ならない
		return elapsedMs === undefined ? [] : [{user: peerNameOf(range), task, elapsedMs, penalty: 0, stage}];
	}));
}

/** 1つの問題で複数の段階に届いていたら、上の段階だけを残す。 */
export function latestStages(solves: readonly Solve[]): readonly Solve[] {
	return solves.filter(({task, stage}) => !stage || !solves.some(other => other.task.id === task.id && (other.stage ?? 0) > stage));
}

/** 経過時間までに AC した人数。 */
export function countSolved({times}: PeerGroup, taskId: string, elapsedMs: number): number {
	return times[taskId]?.filter(time => time <= elapsedMs).length ?? 0;
}

/** 本番とバーチャルの両方に参加した人は、本番の結果を使う。登録だけして提出しなかった人は、参加したとみなさない。 */
export function preferOfficial(official: readonly Participant[], virtual: readonly Participant[]): readonly Participant[] {
	const entered = official.filter(({submitted}) => submitted);
	const names = new Set(entered.map(({name}) => name));
	return [...entered, ...virtual.filter(({name}) => !names.has(name))];
}

export function solvesOf(people: readonly Participant[], tasks: readonly Task[]): readonly Solve[] {
	return people.flatMap(({name, solved}) => tasks.flatMap(task => {
		const result = solved[task.id];
		return result ? [{...result, user: name, task}] : [];
	}));
}

/** 経過時間までの AC を、早い順に並べる。 */
export function solvesUntil(elapsedMs: number, solves: readonly Solve[]): readonly Solve[] {
	return solves.filter(solve => solve.elapsedMs <= elapsedMs).sort((a, b) => a.elapsedMs - b.elapsedMs);
}

/** 通知済みかを記憶するためのキー。 */
export function solveKey({user, task, stage}: Solve): string {
	return stage ? `${user}/${task.id}/${stage}` : `${user}/${task.id}`;
}

/** 1つの問題の AC。画面内の通知は、これを1つ以上並べる。 */
export type TaskSolves = {
	readonly task: Task;
	readonly solves: readonly Solve[];
};

export type DesktopMessage = {
	readonly title: string;
	readonly text: string;
	/** 1つの問題の通知なら、その問題の ID。 */
	readonly taskId?: string;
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

/** 順位表と同じ `(誤答の数)` で表す。無ければ空文字列。 */
export function formatPenalty(penalty: number): string {
	return penalty > 0 ? `(${penalty})` : "";
}

/** 通知に出す相手の名前。 */
export function solverOf({user, stage}: Solve): string {
	return stage ? `${user}の${STAGE_NAMES[stage]}がAC` : user;
}

/** 画面内の通知。少なければ1件ずつ、多ければ1つにまとめて問題ごとに並べる。 */
export function pageMessages(solves: readonly Solve[]): readonly (readonly TaskSolves[])[] {
	if (solves.length <= MAX_SEPARATE) return solves.map(solve => [{task: solve.task, solves: [solve]}]);
	const byTask = Map.groupBy(solves, ({task}) => task.id);
	return [[...byTask.values()].flatMap(group => (group[0] ? [{task: group[0].task, solves: group}] : []))];
}

/** デスクトップ通知。並ぶと邪魔になるので、何件でも1つにまとめる。無ければ null。 */
export function desktopMessage(solves: readonly Solve[]): DesktopMessage | null {
	const lineOf = (solve: Solve): string => {
		return `${solve.task.label} ${solverOf(solve)} ${formatElapsed(solve.elapsedMs)}${formatPenalty(solve.penalty)}`;
	};
	const [first] = solves;
	if (!first) return null;
	if (solves.length === 1) return {title: lineOf(first), text: first.task.name, taskId: first.task.id};
	const rest = solves.length - MAX_DESKTOP_LINES;
	const lines = solves.slice(0, MAX_DESKTOP_LINES).map(lineOf);
	return {title: `${solves.length} 件の AC`, text: [...lines, ...(rest > 0 ? [`ほか ${rest} 件`] : [])].join("\n")};
}
