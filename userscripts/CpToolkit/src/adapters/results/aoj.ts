import {safeJsonParse} from "@atcoder-tools/shared";
import type {KeyValueStore} from "@application/ports/key-value-store";
import type {HttpClient} from "@application/ports/services";
import type {PendingSubmission} from "@application/submission/pending-submissions";
import type {CheckOutcome, ResultSource, SubmissionResult} from "@application/submission/result-source";
import {aojSubmitButton} from "@adapters/judges/aoj";
import {SubmissionMatcher, watchSubmits} from "./after-submit";

/** API の判定の番号。載っていない番号(5 と 9)は、判定中として扱う。 */
const VERDICTS: Readonly<Record<number, string>> = {0: "CE", 1: "WA", 2: "TLE", 3: "MLE", 4: "AC", 6: "OLE", 7: "RE", 8: "PE"};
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
	private readonly matcher: SubmissionMatcher;
	private userId: string | null = null;

	constructor(http: HttpClient, state: KeyValueStore) {
		this.http = http;
		this.matcher = new SubmissionMatcher(state, "aoj");
	}

	/** 提出してもページが変わらず、提出の ID も分からないので、押した時刻を覚えて後で記録を探す。 */
	watch(found: (submissions: readonly PendingSubmission[]) => void): () => void {
		return watchSubmits((clicked) => aojSubmitButton()?.contains(clicked) === true, found);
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

		const {matched, dropped} = this.matcher.match(submissions, (records as ApiSubmission[]).map((record) => {
			return {id: record.judgeId, submittedAt: record.submissionDate, record};
		}));
		const judged = [...matched].flatMap(([id, found]) => {
			const verdict = VERDICTS[found.record.status];
			if (!verdict) return [];
			finished.set(id, this.toResult(found.record, verdict, userId));
			return [found];
		});
		this.matcher.remember(judged);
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
