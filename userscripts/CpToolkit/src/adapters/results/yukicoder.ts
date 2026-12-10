import {safeJsonParse} from "@atcoder-tools/shared";
import type {SubmissionTarget} from "@domain/page/route";
import {isNumber} from "@domain/validation/guards";
import {type KeyValueStore, readStored} from "@application/ports/key-value-store";
import type {HttpClient} from "@application/ports/services";
import type {PendingSubmission} from "@application/submission/pending-submissions";
import type {CheckOutcome, ResultSource, SubmissionResult} from "@application/submission/result-source";
import {onSubmitClick} from "./submit-click";

const SUBMISSION_PATH = /^\/submissions\/(\d+)\/?$/;
const SUBMITTED_KEY = "result-notifier:yukicoder:submittedAt";
/** 提出ボタンを押してから、提出のページが開くまでの時間。 */
const REDIRECT_MS = 60_000;
/** 判定が出る前の表示。ほかに「3/10」のような進み具合も出る。 */
const PENDING_PATTERN = /^(?:|WJ|WJ_PURE|Judge|\d+\s*\/\s*\d+.*)$/;

/** 提出の詳細の表で、見出しが label の行の値。 */
function cellOf(page: Document, label: string): HTMLTableCellElement | null {
	for (const row of page.querySelectorAll<HTMLTableRowElement>("#content table tr")) {
		if (row.cells[0]?.textContent?.trim() === label) return row.cells[1] ?? null;
	}
	return null;
}

function problemName(page: Document): string {
	return cellOf(page, "問題")?.textContent?.trim() ?? "";
}

export class YukicoderResultSource implements ResultSource {
	readonly site = "yukicoder";
	readonly intervalMs = 2000;
	private readonly http: HttpClient;
	private readonly state: KeyValueStore;
	private readonly target: SubmissionTarget;

	constructor(http: HttpClient, state: KeyValueStore, target: SubmissionTarget) {
		this.http = http;
		this.state = state;
		this.target = target;
	}

	/**
	 * 提出すると詳細のページへ移る。そのページが自分の提出で、判定中か、提出ボタンを押した直後なら登録する。
	 * 判定が速く、開いたときに終わっていることがあるので、押した時刻を覚えておく。
	 */
	watch(found: (submissions: readonly PendingSubmission[]) => void): () => void {
		const id = SUBMISSION_PATH.exec(location.pathname)?.[1];
		const status = document.querySelector("#status")?.textContent?.trim();
		const me = document.querySelector("#usermenu-btn")?.getAttribute("href");
		// 欄には、その人の提出の一覧へのリンクと、利用者のページへのリンクがある
		const links = [...cellOf(document, "ユーザー")?.querySelectorAll("a") ?? []];
		if (id && status !== undefined && me && links.some((link) => link.getAttribute("href") === me)) {
			const justSubmitted = Date.now() - readStored(this.state, SUBMITTED_KEY, isNumber, 0) < REDIRECT_MS;
			if (justSubmitted) this.state.set(SUBMITTED_KEY, 0);
			if (justSubmitted || PENDING_PATTERN.test(status)) found([{id, contestId: "", taskName: problemName(document), addedAt: Date.now()}]);
		}
		const selector = this.target.submitButtons.join(",");
		return onSubmitClick((clicked) => clicked.closest(selector) !== null, () => this.state.set(SUBMITTED_KEY, Date.now()));
	}

	async check(submissions: readonly PendingSubmission[]): Promise<CheckOutcome> {
		const finished = new Map<string, SubmissionResult>();
		const checkOne = async ({id}: PendingSubmission): Promise<boolean> => {
			const url = `${location.origin}/submissions/${encodeURIComponent(id)}`;
			const response = await this.http.send({url: `${url}/status`});
			const {status} = safeJsonParse<{status?: unknown}>(response.text, {});
			if (response.status !== 200) return false;
			if (typeof status !== "string" || PENDING_PATTERN.test(status)) return true;
			// 状態の応答には時間とメモリが無いので、詳細のページから読む
			const detail = await this.http.send({url});
			if (detail.status !== 200) return false;
			const page = new DOMParser().parseFromString(detail.text, "text/html");
			const time = cellOf(page, "実行時間")?.textContent?.split("/")[0]?.trim() ?? "";
			const memory = cellOf(page, "実行使用メモリ")?.textContent?.trim() ?? "";
			finished.set(id, {verdict: status, title: problemName(page), metrics: [time, memory], url});
			return true;
		};
		const checks = await Promise.allSettled(submissions.map(checkOne));
		return {finished, ok: checks.every((result) => result.status === "fulfilled" && result.value)};
	}
}
