import {safeJsonParse} from "@atcoder-tools/shared";
import type {SubmissionTarget} from "@domain/page/route";
import {type KeyValueStore, readStored} from "@application/ports/key-value-store";
import type {HttpClient} from "@application/ports/services";
import type {PendingSubmission} from "@application/submission/pending-submissions";
import type {CheckOutcome, ResultSource, SubmissionResult} from "@application/submission/result-source";
import {isNumber} from "@domain/validation/guards";
import {onSubmitClick} from "./submit-click";

/** API の判定の番号。載っていない番号(5 と 9)は、判定中として扱う。 */
const VERDICTS: Readonly<Record<number, string>> = {0: "CE", 1: "WA", 2: "TLE", 3: "MLE", 4: "AC", 6: "OLE", 7: "RE", 8: "PE"};
const LAST_KEY = "result-notifier:aoj:last";
/** 押した直後の2回目のクリックは、同じ提出として扱う。 */
const SAME_SUBMIT_MS = 5000;
/** この端末とサーバーの時計のずれの許容。 */
const CLOCK_SKEW_MS = 10_000;
/** 提出の記録が現れないまま、この時間が過ぎたら待つのをやめる(提出できなかった場合)。 */
const GIVE_UP_MS = 3 * 60 * 1000;
const RECENT_COUNT = 10;

type ApiSubmission = {
	readonly judgeId: number;
	readonly problemId: string;
	readonly language: string;
	readonly status: number;
	/** 100分の1秒の単位。 */
	readonly cpuTime: number;
	readonly memory: number;
	readonly accuracy?: string;
	readonly submissionDate: number;
};

export class AojResultSource implements ResultSource {
	readonly site = "aoj";
	readonly intervalMs = 2000;
	private readonly http: HttpClient;
	private readonly state: KeyValueStore;
	private readonly target: SubmissionTarget;
	private userId: string | null = null;

	constructor(http: HttpClient, state: KeyValueStore, target: SubmissionTarget) {
		this.http = http;
		this.state = state;
		this.target = target;
	}

	/** 提出してもページが変わらず、提出の ID も分からないので、押した時刻を覚えて後で記録を探す。 */
	watch(found: (submissions: readonly PendingSubmission[]) => void): () => void {
		let lastClick = 0;
		return onSubmitClick(this.target, () => {
			const now = Date.now();
			if (now - lastClick < SAME_SUBMIT_MS) return;
			lastClick = now;
			found([{id: `after:${now}`, contestId: "", taskName: "", addedAt: now}]);
		});
	}

	async check(submissions: readonly PendingSubmission[]): Promise<CheckOutcome> {
		const finished = new Map<string, SubmissionResult>();
		const userId = await this.loadUserId();
		if (!userId) return {finished, ok: false};
		const response = await this.http.send({
			url: `${location.origin}/api/submission_records/users/${encodeURIComponent(userId)}?page=0&size=${RECENT_COUNT}`,
		});
		const records = safeJsonParse<unknown>(response.text, null);
		if (response.status !== 200 || !Array.isArray(records)) return {finished, ok: false};

		const oldestFirst = (records as ApiSubmission[]).toSorted((a, b) => a.judgeId - b.judgeId);
		const last = readStored(this.state, LAST_KEY, isNumber, 0);
		const claimed = new Set<number>();
		const dropped: string[] = [];
		let newest = last;
		for (const {id, addedAt} of submissions.toSorted((a, b) => a.addedAt - b.addedAt)) {
			const record = oldestFirst.find(({judgeId, submissionDate}) => {
				return judgeId > last && !claimed.has(judgeId) && submissionDate >= addedAt - CLOCK_SKEW_MS;
			});
			if (!record) {
				if (Date.now() - addedAt > GIVE_UP_MS) dropped.push(id);
				continue;
			}
			claimed.add(record.judgeId);
			const verdict = VERDICTS[record.status];
			if (!verdict) continue;
			newest = Math.max(newest, record.judgeId);
			finished.set(id, this.toResult(record, verdict, userId));
		}
		if (newest > last) this.state.set(LAST_KEY, newest);
		return {finished, dropped, ok: true};
	}

	private toResult(record: ApiSubmission, verdict: string, userId: string): SubmissionResult {
		const {judgeId, problemId, language, cpuTime, memory, accuracy} = record;
		const cases = verdict !== "AC" && accuracy ? [accuracy] : [];
		const path = [userId, "submissions", "1", problemId, "judge", judgeId, language].map((part) => encodeURIComponent(part)).join("/");
		return {
			verdict,
			title: problemId,
			metrics: [...cases, `${cpuTime * 10} ms`, `${memory} KiB`],
			url: `${location.origin}/status/users/${path}`,
		};
	}

	private async loadUserId(): Promise<string | null> {
		if (this.userId) return this.userId;
		const response = await this.http.send({url: `${location.origin}/api/self`});
		const {id} = safeJsonParse<{id?: unknown}>(response.text, {});
		this.userId = response.status === 200 && typeof id === "string" ? id : null;
		return this.userId;
	}
}
