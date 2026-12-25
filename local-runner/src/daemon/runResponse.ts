import os from "node:os";
import {AppError, type LocalRunnerFailureResponse, type LocalRunnerRunResponse, STALE_PROGRAM, toErrorInfo} from "@cp-tools/shared";
import * as config from "../config";
import * as formatter from "../utils/formatter";
import {logger} from "../utils/logging";
import type {ProcessOutcome} from "./processRunner";

// 実行の応答の組み立て。Java とコマンドで動かす言語の両方が使う。

/** 実行の結果が無いときの応答。 */
export function notRunResponse(status: LocalRunnerRunResponse["status"], exitCode: number, stderr: string, time = 0): LocalRunnerRunResponse {
	return {status, exitCode, stdout: "", stderr, time, stdoutTruncated: false, stderrTruncated: false, memory: 0};
}

/** リクエストを処理できなかったときの応答。stderr は、error を読まない相手のために残す。例外の中身が漏れないよう、stderr も error から作る。 */
export function failureResponse(failure: unknown): LocalRunnerFailureResponse {
	const error = toErrorInfo(failure);
	return {
		status: error.kind === "usage" || error.kind === "input" ? "badRequest" : "internalError",
		stderr: error.hint ? `${error.message}\n  ${error.hint}` : error.message,
		error,
	};
}

/** 解答を実行できなかったときの応答。 */
export function failedRunResponse(failure: unknown): LocalRunnerRunResponse {
	const {status, stderr, error} = failureResponse(failure);
	return {...notRunResponse(status, -1, stderr), error};
}

export function missingProgramResponse(programId: string): LocalRunnerRunResponse {
	return failedRunResponse(new AppError("usage", `Prepared program is unavailable: ${programId}`, {code: STALE_PROGRAM}));
}

/** コンパイルエラーを実行の応答にして、記録する。Wait と Total は、コンパイルを待った時間になる。 */
export function compileErrorResponse(diagnostics: string, language: string, receivedAt: number): LocalRunnerRunResponse {
	const response = notRunResponse("compileError", 1, diagnostics);
	const waitTime = Date.now() - receivedAt;
	logger.info(formatter.formatRunSummary(response, waitTime, waitTime, "compile", language));
	return response;
}

/** コマンドで動かした解答のプロセスの結果を、実行の応答にする。 */
export function toRunResponse(outcome: ProcessOutcome): LocalRunnerRunResponse {
	const base = {
		stdout: outcome.stdout,
		stdoutTruncated: outcome.stdoutTruncated,
		stderrTruncated: outcome.stderrTruncated,
		memory: 0,
		peakMemory: outcome.peakMemoryKb,
	};
	if (outcome.timedOut) {
		const timeoutMs = config.RUNNER_CONFIG.runTimeoutMs;
		return {
			...base,
			status: "timeLimitExceeded",
			exitCode: 124,
			stderr: `Execution timed out after ${timeoutMs}ms.\n${outcome.stderr}`.trim(),
			time: timeoutMs,
		};
	}
	if (outcome.signal !== null) {
		const signalNumber = (os.constants.signals as Record<string, number>)[outcome.signal] ?? 0;
		return {
			...base,
			status: "runtimeError",
			exitCode: 128 + signalNumber,
			stderr: `${outcome.stderr}${outcome.stderr && !outcome.stderr.endsWith("\n") ? "\n" : ""}Terminated by ${outcome.signal}.`,
			time: outcome.timeMs,
		};
	}
	return {
		...base,
		status: outcome.exitCode === 0 ? "success" : "runtimeError",
		exitCode: outcome.exitCode,
		stderr: outcome.stderr,
		time: outcome.timeMs,
	};
}
