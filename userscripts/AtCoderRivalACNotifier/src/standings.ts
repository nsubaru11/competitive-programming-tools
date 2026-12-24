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

/** 仮想の相手のもとにする参加者の、コンテスト前のレートの範囲（rating ± gap）。 */
export type PeerRange = {
	readonly rating: number;
	readonly gap: number;
};

/** 仮想の相手のもとにする参加者の選び方。 */
export type PeerSelection =
	/** 終わったコンテストで1回以上提出した人を、そのコンテストの前のレートで選ぶ。 */
	| {readonly by: "formerRating"; readonly range: PeerRange}
	/** 開催中のコンテストの登録者を、いまのレートで選ぶ。提出していない人が参加しているかは、まだ分からない。 */
	| {readonly by: "currentRating"; readonly range: PeerRange}
	/** 前に選んだ人を、もう一度選ぶ。 */
	| {readonly by: "name"; readonly names: readonly string[]};

/** 順位表から読み取る範囲。 */
export type StandingsQuery = {
	readonly names: readonly string[];
	/** 指定すると、仮想の相手のもとにする参加者も読む。 */
	readonly peers: PeerSelection | null;
};

/** 順位表のうち、通知に使う部分。 */
export type StandingsSlice = {
	readonly tasks: readonly Task[];
	/** query.names のうち、順位表に載っている人。 */
	readonly people: readonly Participant[];
	/** query.peers で選んだ参加者。 */
	readonly peers: readonly Participant[];
	/** people に、いまバーチャル参加をしている人がいる。 */
	readonly ongoing: boolean;
	/** レートの付くコンテストか。付かなければ、参加者のコンテスト前のレートは分からない。 */
	readonly rated: boolean;
	/** レートが確定した。レートの付かないコンテストでは false のまま。 */
	readonly fixed: boolean;
};

/** 順位表を読めない理由。利用者が次にすることの違うものを分ける。 */
export type UnreadableReason = "signedOut" | "disconnected" | "busy" | "unexpected";

/** 順位表を読めなかった。 */
export class StandingsError extends Error {
	readonly reason: UnreadableReason;

	constructor(message: string, reason: UnreadableReason) {
		super(message);
		this.name = "StandingsError";
		this.reason = reason;
	}
}

type RawRow = {
	readonly UserScreenName: string;
	readonly Rating: number;
	/** コンテスト前のレート。結果が確定するまでと、レートの付かないコンテストでは 0。 */
	readonly OldRating: number;
	/** レートの変動の対象か。 */
	readonly IsRated: boolean;
	readonly IsTeam: boolean;
	/** バーチャルの順位表では、参加中の人の経過時間が入る。参加を終えた人は -1。 */
	readonly Additional: Readonly<Record<string, number>> | null;
	readonly TaskResults: Readonly<Record<string, {readonly Status: number; readonly Elapsed: number; readonly Penalty: number}>>;
};

/** サイトの順位表の JSON のうち、読む項目だけの型。 */
export type RawStandings = {
	/** レートが確定した。レートの付かないコンテストでは false のまま。 */
	readonly Fixed: boolean;
	readonly TaskInfo: readonly {readonly Assignment: string; readonly TaskName: string; readonly TaskScreenName: string}[];
	readonly StandingsData: readonly RawRow[];
};

/**
 * 順位表の JSON から、通知に使う部分だけを取り出す。
 * 関数の文字列を別スレッドで動かすので（readStandings）、この関数の外にある値を使わない。
 */
export function sliceStandings(raw: RawStandings, {names, peers: selection}: StandingsQuery): StandingsSlice {
	const AC_STATUS = 1;
	const NANOSECONDS_PER_MS = 1_000_000;
	// 範囲を広げたときに、毎回の処理と記録が重くならない人数
	const MAX_PEERS = 1000;

	const hasSubmitted = (row: RawRow): boolean => Object.keys(row.TaskResults).length > 0;
	const toParticipant = (row: RawRow): Participant => {
		const solved = Object.entries(row.TaskResults).flatMap(([id, {Status, Elapsed, Penalty}]) => {
			return Status === AC_STATUS ? [[id, {elapsedMs: Elapsed / NANOSECONDS_PER_MS, penalty: Penalty}] as const] : [];
		});
		return {name: row.UserScreenName, submitted: hasSubmitted(row), solved: Object.fromEntries(solved)};
	};
	const rows = raw.StandingsData.filter(row => !row.IsTeam);
	const rated = raw.Fixed || rows.some(row => row.IsRated);
	const pick = (chosen: readonly string[]): readonly RawRow[] => {
		const wanted = new Set(chosen);
		return rows.filter(row => wanted.has(row.UserScreenName));
	};
	const pickPeers = (): readonly RawRow[] => {
		if (!selection) return [];
		if (selection.by === "name") return pick(selection.names);
		const {by, range} = selection;
		if (by === "formerRating" && !rated) return [];
		// レートが確定するまでは、いまのレートがコンテスト前のレートになる
		const ratingOf = (row: RawRow): number => (by === "formerRating" && raw.Fixed ? row.OldRating : row.Rating);
		const near = rows
			.filter(row => ratingOf(row) > 0 && Math.abs(ratingOf(row) - range.rating) <= range.gap)
			.filter(row => by === "currentRating" || hasSubmitted(row))
			.sort((a, b) => ratingOf(a) - ratingOf(b));
		// 多すぎるときは、範囲の全体から均等に選ぶ
		const step = Math.max(near.length / MAX_PEERS, 1);
		return near.filter((_, index) => Math.floor(index / step) !== Math.floor((index - 1) / step));
	};
	const people = pick(names);
	return {
		tasks: raw.TaskInfo.map(task => ({id: task.TaskScreenName, label: task.Assignment, name: task.TaskName})),
		people: people.map(toParticipant),
		peers: pickPeers().map(toParticipant),
		ongoing: people.some(row => Number(row.Additional?.["standings.virtualElapsed"] ?? -1) >= 0),
		rated,
		fixed: raw.Fixed,
	};
}

type Reply = {readonly slice: StandingsSlice} | {readonly reason: UnreadableReason; readonly error: string};

/**
 * 順位表を取得し、通知に使う部分だけを返す。
 * sliceStandings と同じく、関数の文字列を別スレッドで動かすので、この関数の外にある値を使わない。
 */
export async function fetchSlice(url: string, query: StandingsQuery, slice: typeof sliceStandings): Promise<Reply> {
	let response: Response;
	let body: string;
	try {
		response = await fetch(url, {credentials: "include"});
		body = await response.text();
	} catch (error) {
		return {reason: "disconnected", error: String(error)};
	}
	const {ok, status} = response;
	// ログインが切れていると、ログインのページに転送される
	if (response.url.startsWith("https://atcoder.jp/login")) return {reason: "signedOut", error: "Redirected to the login page"};
	if (!ok) return {reason: status === 429 || status >= 500 ? "busy" : "unexpected", error: `HTTP ${status}`};
	try {
		return {slice: slice(JSON.parse(body), query)};
	} catch (error) {
		return {reason: "unexpected", error: String(error)};
	}
}

/**
 * サイトの順位表を読む。読めなければ StandingsError を投げる。
 * 参加者の多いコンテストでは 10 MB を超え、解析に 0.1 秒ほどかかるので、入力が引っかからないよう別スレッドで読む。
 */
export async function readStandings(contestId: string, board: Board, query: StandingsQuery): Promise<StandingsSlice> {
	const url = `https://atcoder.jp/contests/${contestId}/standings/${board === "virtual" ? "virtual/" : ""}json`;
	const source = `(${fetchSlice.toString()})(${JSON.stringify(url)}, ${JSON.stringify(query)}, ${sliceStandings.toString()}).then(reply => postMessage(reply));`;
	const {promise, resolve, reject} = Promise.withResolvers<StandingsSlice>();
	const fail = (reason: UnreadableReason, message: string): void => reject(new StandingsError(`Failed to read ${url}: ${message}`, reason));
	const worker = startWorker(source, data => {
		const reply = data as Reply;
		if ("slice" in reply) resolve(reply.slice);
		else fail(reply.reason, reply.error);
	}, message => fail("unexpected", message));
	try {
		return await promise;
	} finally {
		worker.terminate();
	}
}
