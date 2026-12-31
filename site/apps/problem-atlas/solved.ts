import {errorMessage} from "@cp-tools/shared";
import {explainProblemsFailure, readHistory, type ProblemsReader, type RecentUsers, type SubmissionHistory, type UserCache} from "@cp-tools/shared/site";
import type {SolvedStore} from "./adapters/solved-store";
import {createAccount} from "./ui/account";

/** ページを開いたとき、前に読み終えてからこの時間（秒）が過ぎていれば、新しい提出を読み足す。 */
const REFRESH = 10 * 60;

/** AC した問題の記録。AtCoder は AtCoder Problems から読み、ほかのサイトは利用者が印を付ける。 */
export interface Solved {
	/** AtCoder の ID を入れる欄。 */
	readonly element: HTMLElement;
	/** AC した問題の ID。 */
	readonly ids: ReadonlySet<string>;
	/** 1問でも記録があるか。 */
	readonly hasAny: boolean;
	/** 利用者が付けた印を変える。onChange は呼ばない。 */
	report(id: string, isSolved: boolean): void;
	/** 保存してある提出が古ければ、読み足す。 */
	start(): void;
}

export type SolvedOptions = {
	readonly reader: Pick<ProblemsReader, "submissions">;
	readonly histories: UserCache<SubmissionHistory>;
	readonly recent: RecentUsers;
	readonly store: SolvedStore;
	/** 記録を読める、対応範囲の AtCoder の問題の ID。 */
	readonly readable: ReadonlySet<string>;
	/** AtCoder の記録が変わったとき。 */
	readonly onChange: () => void;
};

const solvedIn = (history: SubmissionHistory | null): ReadonlySet<string> => new Set(history?.submissions.filter(({result}) => result === "AC").map(({problem_id: id}) => id));

export function createSolved({reader, histories, recent, store, readable, onChange}: SolvedOptions): Solved {
	const reported = new Set(store.reported());
	const first = store.user();
	let history = first === null ? null : histories.get(first);
	let accepted = solvedIn(history);
	let ids: ReadonlySet<string> = new Set([...accepted, ...reported]);
	let running = new AbortController();
	/** 読んでいる途中の人。 */
	let loading: string | null = null;

	const change = (next: SubmissionHistory | null): void => {
		history = next;
		const previous = accepted;
		accepted = solvedIn(next);
		ids = new Set([...accepted, ...reported]);
		// AC が変わっていなければ、一覧を作り直さない。読んでいる間に開いた行を閉じないため
		if (accepted.size !== previous.size || [...accepted].some(id => !previous.has(id))) onChange();
	};
	const summary = (): string => history === null ? "" : `AtCoder の${readable.size.toLocaleString()}問のうち${[...accepted].filter(id => readable.has(id)).length.toLocaleString()}問を AC`;

	const load = async (user: string): Promise<void> => {
		// 読んでいる間にもう一度 Enter を押しても、読み直さない
		if (loading?.toLowerCase() === user.toLowerCase()) return;
		running.abort();
		running = new AbortController();
		const {signal} = running;
		loading = user;
		/** 欄と、次に開いたときに表示する人を、正しい表記の ID にする。 */
		const adopt = (id: string): void => {
			store.setUser(id);
			account.correct(id);
		};
		change(histories.get(user));
		if (history !== null) account.correct(history.user);
		account.show("提出を読んでいます…");
		try {
			change(await readHistory(user, {reader, cache: histories, signal, onProgress: ({user: id}, {ratio}) => {
				adopt(id);
				account.progress(ratio);
			}}));
			if (history!.submissions.length === 0) {
				account.show("提出が見つかりませんでした。", true);
				return;
			}
			adopt(history!.user);
			account.show(summary());
		} catch (error) {
			if (signal.aborted) return;
			// 途中まで読めた提出は保存してあるので、一覧にも反映する
			change(histories.get(user));
			const {cause, next} = explainProblemsFailure(error);
			account.show(`${cause}${next}（${errorMessage(error)}）`, true);
			console.error(error);
		} finally {
			if (!signal.aborted) loading = null;
		}
	};
	const clear = (): void => {
		running.abort();
		loading = null;
		store.setUser(null);
		change(null);
		account.show("");
	};
	const account = createAccount(first ?? "", recent, user => {
		if (user === "") return clear();
		recent.add(user);
		void load(user);
	});
	account.show(summary());
	return {
		element: account.element,
		get ids() {
			return ids;
		},
		get hasAny() {
			return ids.size > 0;
		},
		report: (id, isSolved) => {
			if (isSolved) reported.add(id);
			else reported.delete(id);
			store.report(id, isSolved);
			ids = new Set([...accepted, ...reported]);
		},
		start: () => {
			if (first !== null && Date.now() / 1000 - (history?.until ?? 0) > REFRESH) void load(first);
		},
	};
}
