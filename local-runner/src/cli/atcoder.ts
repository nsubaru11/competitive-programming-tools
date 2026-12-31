import fs from "node:fs";
import * as shared from "@cp-tools/shared";
import {CLI_CONFIG, resolveConfiguredPath, SETTINGS} from "../config";
import type {SubmissionFinalResult, SubmitResult, Task} from "../types";
import * as color from "../utils/color";
import {connectionFailure} from "../utils/connectionFailure";
import type {SourceLanguage} from "./language";
import {logger} from "./logger";
import {printWarning} from "./messages";
import * as parser from "./parser";

/** 提出一覧と提出状況の確認は短い間隔で繰り返すので、429 のときは取り直す。 */
const POLL_ATTEMPTS_ON_429 = 4;

/** 送信中に通信が切れ、提出されたかどうかが分からない失敗の code。提出していない失敗と、終了コードを分ける。 */
export const SUBMISSION_UNCERTAIN = "SUBMISSION_UNCERTAIN";

/** ページを取得できなかったことを表す。status は HTTP の状態コード。 */
export class HttpStatusError extends shared.AppError {
	readonly status: number;

	constructor(url: string, status: number) {
		super(status === 404 ? "input" : "external", `Could not get ${url} (status ${status}).`, {
			hint: statusHint(url, status),
			retryable: status === 429 || status >= 500,
		});
		this.status = status;
	}
}

/** 状態コードから分かる、次にすること。 */
function statusHint(url: string, status: number): string | undefined {
	if (status === 429) return "Too many requests were sent. Wait a moment and try again.";
	if (status >= 500) return "The site may be down. Try again later.";
	if (status !== 404) return undefined;
	// AtCoder は、開催中のコンテストのページを、参加登録したアカウントのセッションが無いと 404 にする
	return new URL(url).hostname === "atcoder.jp"
		? "Check the task name. During a contest, register for it and save your session with lr setsession."
		: "Check the problem name.";
}

function notLoggedIn(): shared.AppError {
	return new shared.AppError("input", "You are not logged in to AtCoder: REVEL_SESSION is missing, expired, or has been replaced.", {
		hint: "Save a new one with lr setsession.",
	});
}

function ensureNotLoginPage(body: string, url: string) {
	if (parser.isAtCoderLoginPage(body, url)) throw notLoggedIn();
}

export function toCookieHeader(): string {
	const sessionFromFile = readSessionFromFile();
	if (sessionFromFile) {
		return `REVEL_SESSION=${sessionFromFile}`;
	}
	return "";
}

/** 設定の atcoder.sessionFile から REVEL_SESSION の値を読む。読めなければ空にし、呼び出し側が案内を出す。 */
function readSessionFromFile() {
	try {
		const raw = fs.readFileSync(resolveConfiguredPath(SETTINGS.atcoder.sessionFile), "utf8").trim();
		return raw.replace(/^REVEL_SESSION=/i, "").trim();
	} catch {
		return "";
	}
}

/** 応答が届かなければ、接続先を含む例外にする。 */
async function send(url: string, init: RequestInit): Promise<Response> {
	try {
		const response = await fetch(url, init);
		logger.debug(`GET ${url} -> ${response.status}`);
		return response;
	} catch (error) {
		throw connectionFailure(new URL(url).hostname, error);
	}
}

/** 429 が返ったときは maxAttempts 回まで待って取り直す。既定では取り直さない。 */
export async function httpGetText(url: string, cookieHeader = "", maxAttempts = 1): Promise<string> {
	const headers: Record<string, string> = {
		"User-Agent": CLI_CONFIG.userAgent,
		"Accept-Language": "ja,en;q=0.9",
	};
	if (cookieHeader) headers.Cookie = cookieHeader;

	for (let attempt = 0; attempt < maxAttempts; attempt++) {
		const res = await send(url, {headers, redirect: "follow"});
		if (res.ok) {
			const body = await res.text();
			ensureNotLoginPage(body, res.url);
			return body;
		}
		if (res.status !== 429 || attempt + 1 === maxAttempts) {
			throw new HttpStatusError(url, res.status);
		}
		const retryAfterHeader = res.headers.get("retry-after") || "";
		const retryAfterSec = Number.parseInt(retryAfterHeader, 10);
		const waitMs = Number.isFinite(retryAfterSec) && retryAfterSec > 0
			? retryAfterSec * 1000
			: 700 + attempt * 700;
		await shared.sleep(waitMs);
	}
	throw new HttpStatusError(url, 429);
}

/** その問題の自分の提出のうち、after より新しい最大の ID を返す。after が空なら最新の ID。無ければ空。 */
async function fetchLatestSubmissionId(task: Task, cookieHeader: string, after = "") {
	const listUrl = shared.buildAtCoderSubmissionsMeUrl(task.contestId, {task: task.taskScreenName});
	const html = await httpGetText(listUrl, cookieHeader, POLL_ATTEMPTS_ON_429);
	return parser.findNewestSubmissionId(html, task.contestId, task.taskScreenName, after);
}

async function waitForNewSubmissionId(task: Task, cookieHeader: string, previousSubmissionId: string) {
	const started = Date.now();
	while (Date.now() - started < CLI_CONFIG.submissionIdDetectTimeoutMs) {
		const latestId = await fetchLatestSubmissionId(task, cookieHeader, previousSubmissionId);
		if (latestId) return latestId;
		await shared.sleep(CLI_CONFIG.submissionIdDetectIntervalMs);
	}
	return "";
}

/** 応答の URL のパス。読めなければ空。 */
function pathOf(url: string): string {
	try {
		return new URL(url).pathname.replace(/\/+$/, "");
	} catch {
		return "";
	}
}

/**
 * 送信のあと、今回の提出の ID を決める。提出前の ID より新しい、その問題の行だけを使う。
 * 提出前の ID が分からないとき（429）や、決められないときは、一覧の URL だけを返す。
 */
async function trackNewSubmission(task: Task, cookieHeader: string, html: string, previousSubmissionId: string | null): Promise<SubmitResult> {
	if (previousSubmissionId !== null) {
		const id = parser.findNewestSubmissionId(html, task.contestId, task.taskScreenName, previousSubmissionId)
			// 送信は済んでいるので、一覧を読めなくても失敗にせず、一覧の URL を返す
			|| await waitForNewSubmissionId(task, cookieHeader, previousSubmissionId).catch((error: unknown) => {
				logger.debug("Could not read the list of submissions", error);
				return "";
			});
		if (id) return {submissionId: id, submissionUrl: shared.buildAtCoderSubmissionUrl(task.contestId, id)};
	}
	return {
		submissionId: "-",
		submissionUrl: shared.buildAtCoderSubmissionsMeUrl(task.contestId, {task: task.taskScreenName}),
		trackingUnavailable: true,
	};
}

function parseRetryAfterToMs(headerValue: string | null, fallbackMs: number) {
	const sec = Number.parseInt((headerValue || "").trim(), 10);
	if (Number.isFinite(sec) && sec > 0) {
		return sec * 1000;
	}
	return fallbackMs;
}

async function postSubmitWithRetry(task: Task, url: string, headers: Record<string, string>, body: string) {
	for (let attempt = 0; attempt < CLI_CONFIG.submitPostRetryMax; attempt++) {
		const res = await fetch(url, {
			method: "POST",
			headers,
			redirect: "follow",
			body,
		}).catch((error: unknown) => {
			// 届いたかどうかは分からないので、送り直す前に確かめてもらう
			const listUrl = shared.buildAtCoderSubmissionsMeUrl(task.contestId, {task: task.taskScreenName});
			throw new shared.AppError("external", `The connection was lost while submitting, so the code may have been submitted: ${shared.errorMessage(error)}`, {
				hint: `Check the list before trying again: ${listUrl}`,
				code: SUBMISSION_UNCERTAIN,
				cause: error,
			});
		});
		logger.debug(`POST ${url} -> ${res.status}`);
		// 転送された後の 429 は提出一覧などのもので、提出は受け付けられているかもしれない
		if (res.status !== 429 || res.redirected) {
			return res;
		}
		if (attempt + 1 >= CLI_CONFIG.submitPostRetryMax) {
			return res;
		}
		const waitMs = parseRetryAfterToMs(
			res.headers.get("retry-after"),
			CLI_CONFIG.submitPostRetryBaseMs * (attempt + 1),
		);
		printWarning(`AtCoder is limiting requests (status 429). Submitting again in ${(waitMs / 1000).toFixed(1)}s...`);
		await shared.sleep(waitMs);
	}
	throw new Error("Unreachable submit retry state.");
}

/** AtCoder の提出ページから提出し、提出の ID と URL を返す。拒否されたら、次の言語の候補で送り直す。 */
export async function submitToAtCoder(
	task: Task,
	sourceCode: string,
	cookieHeader: string,
	language: SourceLanguage,
): Promise<SubmitResult> {
	if (!cookieHeader) {
		throw notLoggedIn();
	}
	const submitPage = await httpGetText(task.submitUrl, cookieHeader);
	const csrfToken = parser.extractCsrfToken(submitPage);
	const submitForm = parser.extractSubmitForm(submitPage, task);
	const languageCandidates = parser.chooseSubmitLanguageIds(
		parser.extractLanguageOptionsFromSubmitPage(submitPage, task.taskScreenName),
		language,
		CLI_CONFIG.defaultLanguageId,
	);
	// 提出前の最新の ID。429 で読めなければ null にし、提出のあとで新旧を比べない。
	let previousSubmissionId: string | null;
	try {
		previousSubmissionId = await fetchLatestSubmissionId(task, cookieHeader);
	} catch (error) {
		if (!(error instanceof HttpStatusError) || error.status !== 429) throw error;
		previousSubmissionId = null;
		printWarning("AtCoder is limiting requests (status 429). The code will be submitted, but its result may not be shown here.");
	}

	// 次の言語の候補で送り直すのは、提出ページに戻されて拒否が分かったときだけ。
	// 受け付けられたか分からないときに送り直すと、同じコードを2回提出してしまう。
	let lastRejectReason = "";
	for (const languageId of languageCandidates) {
		const params = new URLSearchParams();
		for (const [k, v] of submitForm.formValues.entries()) {
			params.set(k, v);
		}
		params.set("data.TaskScreenName", task.taskScreenName);
		params.set("data.LanguageId", languageId);
		params.set("sourceCode", sourceCode);
		params.set("csrf_token", csrfToken);
		console.log(`LanguageId: ${languageId}`);

		const submitHeaders = {
			"Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
			"User-Agent": CLI_CONFIG.userAgent,
			"Accept-Language": "ja,en;q=0.9",
			Origin: "https://atcoder.jp",
			Referer: task.submitUrl,
			Cookie: cookieHeader,
		};
		const res = await postSubmitWithRetry(task, submitForm.actionUrl, submitHeaders, params.toString());
		if (!res.ok && res.status < 500 && !res.redirected) {
			lastRejectReason = `the request failed (status ${res.status}).`;
			continue;
		}
		// 読めなかった本文は null にし、提出の一覧で確かめる
		const html = res.ok
			? await res.text().catch((error: unknown) => {
				logger.debug("Could not read the response to the submission", error);
				return null;
			})
			: null;
		if (html !== null) ensureNotLoginPage(html, res.url);
		const redirectMatch = pathOf(res.url).match(/\/submissions\/(\d+)$/);
		if (redirectMatch) {
			return {
				submissionId: redirectMatch[1],
				submissionUrl: res.url,
			};
		}
		if (html !== null && pathOf(res.url).endsWith("/submit")) {
			lastRejectReason = parser.extractSubmitFailureReason(html) || "AtCoder showed the submit page again without a reason.";
			continue;
		}
		return await trackNewSubmission(task, cookieHeader, html ?? "", previousSubmissionId);
	}

	throw new shared.AppError("external", `AtCoder did not accept the submission: ${lastRejectReason}`, {hint: `You can submit in the browser: ${task.submitUrl}`});
}

export function formatMetricValue(value: string): string {
	return value && String(value).trim() ? String(value).trim() : "N/A";
}

// ジャッジ確定を表す終端ステータス。これ以外（WJ / WR / 空 / "3/14" 等の進捗）はまだ判定中。
const TERMINAL_SUBMISSION_STATUSES = new Set(["AC", "WA", "TLE", "MLE", "RE", "OLE", "IE", "CE", "QLE"]);

/**
 * status/json API をポーリングしてジャッジ確定まで待つ。
 * 提出詳細ページ（/submissions/<id>）は WAF に 403 で弾かれるため、
 * 提出一覧が内部で使う JSON API を使う（自分の提出のみ、要ログイン）。
 *
 * 確定判定は「サーバーが Interval を返さなくなった」かつ「ステータスが終端（AC/WA/...）」の両方が
 * 揃ったときのみとする。提出直後に Result が空、または WJ のまま Interval がまだ付かない一過性の
 * 状態を「確定」と誤認して早期に打ち切らないための二重条件。
 * 待つ時間（設定の atcoder.resultWaitMs）のうちに確定しなければ null を返す。
 */
export async function pollSubmissionFinal(
	contestId: string,
	submissionId: string,
	cookieHeader: string,
): Promise<SubmissionFinalResult | null> {
	const statusUrl = shared.buildAtCoderSubmissionStatusJsonUrl(contestId, [submissionId]);
	const started = Date.now();
	let lastStatus = "";
	while (Date.now() - started < CLI_CONFIG.submissionPollTimeoutMs) {
		const body = await httpGetText(statusUrl, cookieHeader, POLL_ATTEMPTS_ON_429);
		const snapshot = parser.parseSubmissionStatusJson(body, submissionId);
		const display = snapshot.status || lastStatus || "WJ";
		if (display !== lastStatus) {
			console.log(`Status: ${color.colorizeStatus(display)}`);
			lastStatus = display;
		}
		const isTerminal = TERMINAL_SUBMISSION_STATUSES.has(snapshot.status.toUpperCase());
		if (!snapshot.pending && isTerminal) {
			// 確定。この時点で実行時間・メモリも埋まっている。
			return {status: snapshot.status, execTime: snapshot.execTime, memory: snapshot.memory};
		}
		// ジャッジ中はサーバーの推奨間隔（Interval）を尊重。まだ Result 未反映等の一過性状態なら最小間隔で再試行。
		const waitMs = Math.max(snapshot.intervalMs, CLI_CONFIG.submissionPollIntervalMs);
		await shared.sleep(waitMs);
	}
	return null;
}
