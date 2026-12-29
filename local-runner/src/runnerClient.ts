import {AppError, fromErrorInfo, type LocalRunnerRequest, safeJsonParse} from "@cp-tools/shared";
import {CLI_CONFIG, SETTINGS} from "./config";
import type {RunnerStatusInfo} from "./types";

type ServerStatus = RunnerStatusInfo | {status: "starting"; offline: boolean};

/** サーバーの状態確認と終了リクエスト。 */
type ManagementRequest = {mode: "status"} | {mode: "shutdown"};

/** Local Runner のサーバーへリクエストを送る。timeoutMs を省くと応答まで待つ。接続できなければ例外になる。 */
export function postToRunner(request: LocalRunnerRequest | ManagementRequest, timeoutMs?: number): Promise<Response> {
	return fetch(CLI_CONFIG.defaultLocalRunnerUrl, {
		method: "POST",
		redirect: "error",
		headers: {"Content-Type": "application/json"},
		body: JSON.stringify(request),
		...(timeoutMs === undefined ? {} : {signal: AbortSignal.timeout(timeoutMs)}),
	});
}

/** 起動中のサーバーも検出する。応答がない場合や別のサービスが応答した場合は null。 */
export async function getRunnerStatus(timeoutMs: number): Promise<ServerStatus | null> {
	try {
		const response = await postToRunner({mode: "status"}, timeoutMs);
		if (!response.ok && response.status !== 503) return null;
		const info = await response.json() as ServerStatus | null;
		if (response.status === 503 && info?.status === "starting") return info;
		if (!response.ok || info?.status !== "running" || typeof info.pid !== "number") return null;
		return Array.isArray(info.languages) && Array.isArray(info.skippedLanguages) ? info : null;
	} catch {
		return null;
	}
}

/** 外部通信の直前に、CLI と常駐サーバーの両方で通信が許されていることを確かめる。 */
export async function requireOnline(action: string): Promise<void> {
	if (SETTINGS.offline) {
		throw new AppError("environment", `Offline mode: cannot ${action}.`, {
			hint: 'Check --offline and the "offline" setting. Restart the server with lr stop and lr serve after changing it.',
		});
	}
	const status = await getRunnerStatus(1500);
	if (status?.offline) {
		throw new AppError("environment", `The server is offline. Cannot ${action}.`, {
			hint: "Restart the server with lr stop and lr serve to apply the current settings.",
		});
	}
}

/** リクエストを送り、2xx 以外なら例外にして JSON を返す。サーバーが理由を返していれば、それを例外のメッセージにする。 */
export async function requestRunner<T>(request: LocalRunnerRequest): Promise<T> {
	let response: Response;
	let text: string;
	try {
		response = await postToRunner(request);
		text = await response.text();
	} catch (error) {
		// 起動は確かめてから送るので、ここで失敗するのは、待つ間にサーバーが止まったとき
		throw new AppError("environment", "The connection to Local Runner was lost.", {
			hint: "Check it with lr status, and run the command again.",
			retryable: true,
			cause: error,
		});
	}
	if (response.ok) return JSON.parse(text) as T;
	const failure = safeJsonParse<{error?: unknown; stderr?: unknown} | null>(text, null);
	const reason = typeof failure?.stderr === "string" && failure.stderr !== "" ? failure.stderr : `Local Runner returned an error (status ${response.status}).`;
	throw fromErrorInfo(failure?.error) ?? new AppError(response.status < 500 ? "input" : "internal", reason);
}
