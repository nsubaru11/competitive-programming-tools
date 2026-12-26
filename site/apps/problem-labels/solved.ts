import {errorMessage, explainProblemsFailure, type ProblemsReader} from "@cp-tools/shared";
import type {SolvedStore} from "./adapters/solved-store";
import {loadSolved, type SolvedRecord} from "./load-solved";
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
	/** 保存してある記録が古ければ、読み足す。 */
	start(): void;
}

export type SolvedOptions = {
	readonly reader: Pick<ProblemsReader, "submissions">;
	readonly store: SolvedStore;
	/** 記録を読める、対応範囲の AtCoder の問題の ID。 */
	readonly readable: ReadonlySet<string>;
	/** AtCoder の記録が変わったとき。 */
	readonly onChange: () => void;
};

export function createSolved({reader, store, readable, onChange}: SolvedOptions): Solved {
	let record = store.record();
	let ids: ReadonlySet<string> = new Set();
	let running = new AbortController();
	const reported = new Set(store.reported());

	const collect = (): void => {
		ids = new Set([...record?.ids ?? [], ...reported]);
	};
	const change = (next: SolvedRecord | null): void => {
		record = next;
		store.setRecord(next);
		collect();
		onChange();
	};
	const summary = (): string => {
		if (record === null) return "";
		const count = record.ids.filter(id => readable.has(id)).length;
		return `${record.user} さん：AtCoder の${readable.size.toLocaleString()}問のうち、${count.toLocaleString()}問を AC`;
	};
	const show = (message = summary(), isError = false): void => account.update(record?.user ?? null, message, isError);

	const load = async (user: string): Promise<void> => {
		running.abort();
		running = new AbortController();
		const {signal} = running;
		const stored = store.record();
		const saved = stored?.user.toLowerCase() === user.toLowerCase() ? stored : null;
		account.update(record?.user ?? null, `${user} さんの提出を読んでいます…`);
		try {
			const loaded = await loadSolved(user, {reader, saved, signal, onProgress: partial => {
				// 途中で閉じても、次は続きから読めるようにする。別の人の記録は、読み終えるまで消さない
				if ((stored === null || saved !== null) && partial.ids.length > 0) store.setRecord(partial);
				account.update(record?.user ?? null, `${user} さんの提出を、${new Date(partial.readUntil * 1000).getFullYear()}年まで読みました…`);
			}});
			if (loaded.ids.length === 0) {
				show(`${user} さんの AC は見つかりませんでした。ID を確かめてください。`, true);
				return;
			}
			// AC が増えていなければ、一覧を作り直さない。読んでいる間に開いた行を閉じないため
			if (record?.user === loaded.user && record.ids.length === loaded.ids.length) {
				record = loaded;
				store.setRecord(loaded);
			} else change(loaded);
			show();
		} catch (error) {
			if (signal.aborted) return;
			const {cause, next} = explainProblemsFailure(error);
			show(`${cause}${record === null ? "" : "前に読んだ記録を使っています。"}${next}（${errorMessage(error)}）`, true);
			console.error(error);
		}
	};
	const account = createAccount({
		onLoad: user => void load(user),
		onClear: () => {
			running.abort();
			change(null);
			show();
		},
	});
	collect();
	show();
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
			collect();
		},
		start: () => {
			if (record !== null && Date.now() / 1000 - record.fetchedAt > REFRESH) void load(record.user);
		},
	};
}
