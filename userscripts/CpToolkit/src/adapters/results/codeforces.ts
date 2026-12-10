import {safeJsonParse} from "@atcoder-tools/shared";
import type {KeyValueStore} from "@application/ports/key-value-store";
import type {HttpClient} from "@application/ports/services";
import type {PendingSubmission} from "@application/submission/pending-submissions";
import type {CheckOutcome, ResultSource, SubmissionResult} from "@application/submission/result-source";
import {SubmissionMatcher, watchSubmits} from "./after-submit";

/** API の判定を、ほかのサイトと同じ短い形にする。 */
const VERDICTS: Readonly<Record<string, string>> = {
	OK: "AC",
	WRONG_ANSWER: "WA",
	TIME_LIMIT_EXCEEDED: "TLE",
	MEMORY_LIMIT_EXCEEDED: "MLE",
	RUNTIME_ERROR: "RE",
	COMPILATION_ERROR: "CE",
	IDLENESS_LIMIT_EXCEEDED: "ILE",
	PRESENTATION_ERROR: "PE",
	PARTIAL: "PT",
	CHALLENGED: "HACK",
	SKIPPED: "SKIP",
	REJECTED: "REJ",
	SECURITY_VIOLATED: "SV",
	CRASHED: "IE",
	INPUT_PREPARATION_CRASHED: "IE",
	FAILED: "IE",
};
/** 判定が出る前の値。判定の項目そのものが無いこともある。 */
const PENDING_VERDICTS = new Set(["TESTING", "SUBMITTED"]);
/** 一覧に載せる最近の提出の件数。 */
const RECENT_COUNT = 50;
/** これ以上の番号のコンテストは、ジムのページにある。 */
const FIRST_GYM_ID = 100_000;

type ApiSubmission = {
	readonly id: number;
	readonly creationTimeSeconds: number;
	readonly contestId?: number;
	readonly problem: {readonly index: string; readonly name: string};
	readonly verdict?: string;
	readonly testset?: string;
	readonly passedTestCount: number;
	readonly timeConsumedMillis: number;
	readonly memoryConsumedBytes: number;
	readonly points?: number;
};

type ApiResponse = {readonly status?: string; readonly result?: readonly ApiSubmission[]};

/** ログイン中の利用者の名前。ログインしていなければ null。 */
function currentHandle(): string | null {
	const href = document.querySelector('.lang-chooser a[href^="/profile/"]')?.getAttribute("href");
	return href ? href.slice("/profile/".length) : null;
}

/** 提出の一覧から、自分の判定中の提出を集める。全員の一覧もあるので、名前で絞る。 */
function collectPending(handle: string, now: number): PendingSubmission[] {
	return [...document.querySelectorAll<HTMLTableRowElement>("tr[data-submission-id]")].flatMap((row) => {
		const pending = row.querySelector('.status-verdict-cell[waiting="true"], .submissionVerdictWrapper[submissionverdict="TESTING"]');
		const own = [...row.querySelectorAll(".status-party-cell a")].some((link) => link.getAttribute("href") === `/profile/${handle}`);
		const id = row.dataset.submissionId;
		if (!pending || !own || !id) return [];
		return [{id, contestId: "", taskName: row.cells[3]?.textContent?.trim() ?? "", addedAt: now}];
	});
}

/** 提出欄(貼り付け欄かファイル欄のあるフォーム)の、送信ボタンか。ログインなどの同じ見た目のボタンは除く。 */
function isCodeSubmit(clicked: Element): boolean {
	const button = clicked.closest('input[type="submit"], button[type="submit"]');
	return button?.closest("form")?.querySelector('[name="source"], [name="sourceFile"]') != null;
}

function toResult(submission: ApiSubmission, verdict: string): SubmissionResult {
	const code = VERDICTS[verdict] ?? verdict;
	const notes: string[] = [];
	if (code === "PT" && submission.points !== undefined) notes.push(`${submission.points} points`);
	else if (code === "AC" && submission.testset === "PRETESTS") notes.push("pretests");
	else if (code !== "AC" && code !== "CE" && code !== "SKIP") notes.push(`test ${submission.passedTestCount + 1}`);
	const {contestId = 0, id, problem} = submission;
	const kind = contestId >= FIRST_GYM_ID ? "gym" : "contest";
	return {
		verdict: code,
		title: `${problem.index} - ${problem.name}`,
		metrics: [...notes, `${submission.timeConsumedMillis} ms`, `${Math.round(submission.memoryConsumedBytes / 1024)} KiB`],
		url: `${location.origin}/${kind}/${contestId}/submission/${id}`,
	};
}

export class CodeforcesResultSource implements ResultSource {
	readonly site = "codeforces";
	/** API は2秒に1回まで。 */
	readonly intervalMs = 3000;
	private readonly http: HttpClient;
	private readonly matcher: SubmissionMatcher;

	constructor(http: HttpClient, state: KeyValueStore) {
		this.http = http;
		this.matcher = new SubmissionMatcher(state, "codeforces");
	}

	/** 提出ボタンを押した時刻と、開いたページの判定中の行(ほかの端末からの提出など)の両方を待つ。 */
	watch(found: (submissions: readonly PendingSubmission[]) => void): () => void {
		const handle = currentHandle();
		if (!handle) return () => undefined;
		found(collectPending(handle, Date.now()));
		return watchSubmits(isCodeSubmit, found);
	}

	async check(submissions: readonly PendingSubmission[]): Promise<CheckOutcome> {
		const finished = new Map<string, SubmissionResult>();
		const handle = currentHandle();
		if (!handle) return {finished, ok: false};
		const url = `${location.origin}/api/user.status?handle=${encodeURIComponent(handle)}&from=1&count=${RECENT_COUNT}`;
		const response = await this.http.send({url});
		const {status, result} = safeJsonParse<ApiResponse>(response.text, {});
		if (response.status !== 200 || status !== "OK" || !result) return {finished, ok: false};
		const {matched, dropped} = this.matcher.match(submissions, result.map((submission) => {
			return {id: submission.id, submittedAt: submission.creationTimeSeconds * 1000, submission};
		}));
		const judged = [...matched].flatMap(([id, found]) => {
			const {verdict} = found.submission;
			if (!verdict || PENDING_VERDICTS.has(verdict)) return [];
			finished.set(id, toResult(found.submission, verdict));
			return [found];
		});
		this.matcher.remember(judged);
		return {finished, dropped, ok: true};
	}
}
