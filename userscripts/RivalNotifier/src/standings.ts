import {startWorker} from "./worker";

/** 順位表の種類。official は本番、virtual はバーチャル参加の順位表。 */
export type Board = "official" | "virtual";

export type Task = {
	/** 問題の URL に使う ID（abc350_c）。 */
	readonly id: string;
	/** 順位表の見出しの記号（C）。 */
	readonly label: string;
	readonly name: string;
};

export type TaskResult = {
	/** コンテスト（バーチャル参加ではその人の参加）の開始から AC までの時間。 */
	readonly elapsedMs: number;
	/** AC するまでの誤答の数。 */
	readonly penalty: number;
};

export type Participant = {
	readonly name: string;
	/** 1回でも提出したか。登録だけした人も順位表には載る。 */
	readonly submitted: boolean;
	/** AC した問題の結果。キーは問題の ID。 */
	readonly solved: Readonly<Record<string, TaskResult>>;
};

/** 順位表から読み取る範囲。 */
export type StandingsQuery = {
	readonly names: readonly string[];
	/** 指定すると、コンテスト前のレートがこの値に近い参加者も読む。 */
	readonly peerRating: number | null;
};

/** 順位表のうち、通知に使う部分。 */
export type StandingsSlice = {
	readonly tasks: readonly Task[];
	/** query.names のうち、順位表に載っている人。 */
	readonly people: readonly Participant[];
	/** レートの近い参加者。近い順に並ぶ。 */
	readonly peers: readonly Participant[];
};

type RawRow = {
	readonly UserScreenName: string;
	readonly OldRating: number;
	readonly Competitions: number;
	readonly IsTeam: boolean;
	readonly TaskResults: Readonly<Record<string, {readonly Status: number; readonly Elapsed: number; readonly Penalty: number}>>;
};

/** サイトの順位表の JSON のうち、読む項目だけの型。 */
export type RawStandings = {
	readonly TaskInfo: readonly {readonly Assignment: string; readonly TaskName: string; readonly TaskScreenName: string}[];
	readonly StandingsData: readonly RawRow[];
};

/**
 * 順位表の JSON から、通知に使う部分だけを取り出す。
 * 関数の文字列を別スレッドで動かすので（readStandings）、この関数の外にある値を使わない。
 */
export function sliceStandings(raw: RawStandings, {names, peerRating}: StandingsQuery): StandingsSlice {
	const AC_STATUS = 1;
	const NANOSECONDS_PER_MS = 1_000_000;
	// 参加回数が少ない人のレートは、実力より低く出る
	const MIN_COMPETITIONS = 10;
	const MAX_RATING_GAP = 200;
	const MAX_PEERS = 50;

	const toParticipant = (row: RawRow): Participant => {
		const results = Object.entries(row.TaskResults);
		const solved = results.flatMap(([id, {Status, Elapsed, Penalty}]) => {
			return Status === AC_STATUS ? [[id, {elapsedMs: Elapsed / NANOSECONDS_PER_MS, penalty: Penalty}] as const] : [];
		});
		return {name: row.UserScreenName, submitted: results.length > 0, solved: Object.fromEntries(solved)};
	};
	const wanted = new Set(names);
	const rows = raw.StandingsData.filter(row => !row.IsTeam);
	const gap = (row: RawRow): number => Math.abs(row.OldRating - (peerRating ?? 0));
	const peers = peerRating === null ? [] : rows
		.filter(row => row.OldRating > 0 && row.Competitions >= MIN_COMPETITIONS && gap(row) <= MAX_RATING_GAP)
		.filter(row => Object.keys(row.TaskResults).length > 0)
		.sort((a, b) => gap(a) - gap(b))
		.slice(0, MAX_PEERS);
	return {
		tasks: raw.TaskInfo.map(task => ({id: task.TaskScreenName, label: task.Assignment, name: task.TaskName})),
		people: rows.filter(row => wanted.has(row.UserScreenName)).map(toParticipant),
		peers: peers.map(toParticipant),
	};
}

/**
 * サイトの順位表を読む。読めなければ例外を投げる。
 * 参加者の多いコンテストでは 10 MB を超え、解析に 0.1 秒ほどかかるので、入力が引っかからないよう別スレッドで読む。
 */
export async function readStandings(contestId: string, board: Board, query: StandingsQuery): Promise<StandingsSlice> {
	const url = `https://atcoder.jp/contests/${contestId}/standings/${board === "virtual" ? "virtual/" : ""}json`;
	// ログインが切れていると、ログインのページの HTML が返り、JSON として読めずに失敗する
	const source = /* language=JavaScript format=false */ `
(async () => {
	try {
		const response = await fetch(${JSON.stringify(url)}, {credentials: "include"});
		if (!response.ok) throw new Error("HTTP " + response.status);
		postMessage({slice: (${sliceStandings.toString()})(await response.json(), ${JSON.stringify(query)})});
	} catch (error) {
		postMessage({error: String(error)});
	}
})();`;
	const {promise, resolve, reject} = Promise.withResolvers<StandingsSlice>();
	const fail = (message: string): void => reject(new Error(`Failed to read ${url}: ${message}`));
	const worker = startWorker(source, data => {
		const reply = data as {readonly slice: StandingsSlice} | {readonly error: string};
		if ("slice" in reply) resolve(reply.slice);
		else fail(reply.error);
	}, fail);
	try {
		return await promise;
	} finally {
		worker.terminate();
	}
}
