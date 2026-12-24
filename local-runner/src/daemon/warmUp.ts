import fs from "node:fs";
import {AppError, errorMessage} from "@cp-tools/shared";
import {RUNNER_CONFIG} from "../config";
import {logger, trimForLog} from "../utils/logging";
import * as compiler from "./compiler";
import * as dispatcher from "./dispatcher";
import {EMBEDDED_FILES, readEmbeddedText} from "./embedded";

// 起動の直後に、常駐 JVM で変換、コンパイル、実行を一通り行って温める。

// ライブラリの誤りは2行目から場所が並ぶので、数行を示す。すべての誤りは、ライブラリを使う解答の変換で返る
const MAX_DIAGNOSTIC_LINES = 6;

let hasDispatcherWarmedUp = false;

async function buildWarmUpSourceCode() {
	let sourceCode: string;
	try {
		sourceCode = await readEmbeddedText(EMBEDDED_FILES.warmUpSource) ?? fs.readFileSync(RUNNER_CONFIG.warmUpSourceFile, "utf8");
	} catch (error) {
		throw new AppError("environment", `failed to load ${RUNNER_CONFIG.warmUpSourceFile}: ${errorMessage(error)}`, {cause: error});
	}

	const classDeclarationPattern = new RegExp(
		`public\\s+final\\s+class\\s+${RUNNER_CONFIG.warmUpSourceClassName}\\b`,
	);
	if (!classDeclarationPattern.test(sourceCode)) {
		throw new Error(`class declaration not found in ${RUNNER_CONFIG.warmUpSourceFile}`);
	}
	return sourceCode;
}

/** 変換、コンパイル、実行を一通り行い、最初の実行が遅くならないようにする。2回目からは何もしない。 */
export async function warmUpDispatcher(librarySourceRoot: string): Promise<void> {
	if (hasDispatcherWarmedUp) {
		return;
	}
	logger.debug(
		`Warm up dispatcher and common I/O... repeat=${RUNNER_CONFIG.warmUpRepeatCount} timeout=${RUNNER_CONFIG.warmUpRunTimeoutMs}ms`,
	);
	const warmupSourceCode = await buildWarmUpSourceCode();
	const transformed = await dispatcher.queueDispatcherTransform(warmupSourceCode, librarySourceRoot, false, "", false);
	if (transformed.exitCode !== 0) {
		throw new AppError("environment", `[WarmUp] transform failed: ${firstLines(transformed.diagnostics, MAX_DIAGNOSTIC_LINES) || "unknown error"}`);
	}
	// ライブラリに誤りがあっても、使わない解答は動かせる
	if (transformed.diagnostics) logger.warn(firstLines(transformed.diagnostics, MAX_DIAGNOSTIC_LINES));
	const warmupEntry = await compiler.getCompiledEntry(transformed.sourceCode);
	if (warmupEntry.status !== "compiled") {
		throw new AppError("environment", `[WarmUp] compile failed: ${firstLine(warmupEntry.error) || "unknown error"}`);
	}
	for (let i = 1; i <= RUNNER_CONFIG.warmUpRepeatCount; i++) {
		const result = await dispatcher.queueDispatcherRun(warmupEntry, RUNNER_CONFIG.warmUpStdin, {timeoutMs: RUNNER_CONFIG.warmUpRunTimeoutMs});
		if (result.timedOut) {
			throw new AppError("environment", `[WarmUp] run ${i}/${RUNNER_CONFIG.warmUpRepeatCount} timeout ${RUNNER_CONFIG.warmUpRunTimeoutMs}ms`);
		}
		if (result.exitCode !== 0) {
			const err = firstLine(result.stderr);
			throw new AppError("environment", `[WarmUp] run ${i}/${RUNNER_CONFIG.warmUpRepeatCount} runtime error${err ? `: ${trimForLog(err)}` : ""}`);
		}
		logger.debug(`[WarmUp] run ${i}/${RUNNER_CONFIG.warmUpRepeatCount} done ${result.time}ms`);
	}
	hasDispatcherWarmedUp = true;
}

function firstLine(text: string | null | undefined) {
	return firstLines(text, 1);
}

function firstLines(text: string | null | undefined, count: number) {
	if (!text) return "";
	return String(text).replace(/\r\n?/g, "\n").split("\n").slice(0, count).join("\n").trim();
}
