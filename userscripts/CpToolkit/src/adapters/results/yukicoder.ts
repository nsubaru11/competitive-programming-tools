import {safeJsonParse} from "@atcoder-tools/shared";
import type {HttpClient} from "@application/ports/services";
import type {PendingSubmission} from "@application/submission/pending-submissions";
import type {CheckOutcome, ResultSource, SubmissionResult} from "@application/submission/result-source";

const SUBMISSION_PATH = /^\/submissions\/(\d+)\/?$/;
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

	constructor(http: HttpClient) {
		this.http = http;
	}

	/** 提出すると詳細のページへ移るので、そのページが自分の判定中の提出なら登録する。 */
	watch(found: (submissions: readonly PendingSubmission[]) => void): () => void {
		const id = SUBMISSION_PATH.exec(location.pathname)?.[1];
		const status = document.querySelector("#status")?.textContent?.trim();
		const me = document.querySelector("#usermenu-btn")?.getAttribute("href");
		const author = cellOf(document, "ユーザー")?.querySelector("a")?.getAttribute("href");
		if (id && status !== undefined && PENDING_PATTERN.test(status) && me && me === author) {
			found([{id, contestId: "", taskName: problemName(document), addedAt: Date.now()}]);
		}
		return () => undefined;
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
