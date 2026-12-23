import fs from "node:fs";
import {RUNNER_CONFIG} from "../config";
import * as logging from "../utils/logging";
import * as compiler from "./compiler";
import * as dispatcher from "./dispatcher";
import {EMBEDDED_FILES, readEmbeddedText} from "./embedded";

// 起動の直後に、常駐 JVM で変換、コンパイル、実行を一通り行って温める。

// ライブラリの誤りは2行目から場所が並ぶので、変換の失敗は数行を示す
const MAX_DIAGNOSTIC_LINES = 6;

let hasDispatcherWarmedUp = false;

async function buildWarmUpSourceCode() {
	let sourceCode: string;
	try {
		sourceCode = await readEmbeddedText(EMBEDDED_FILES.warmUpSource) ?? fs.readFileSync(RUNNER_CONFIG.warmUpSourceFile, "utf8");
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		throw new Error(`failed to load ${RUNNER_CONFIG.warmUpSourceFile}: ${message}`, {cause: error});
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
	logging.logInfo(
		`Warm up dispatcher and common I/O... repeat=${RUNNER_CONFIG.warmUpRepeatCount} timeout=${RUNNER_CONFIG.warmUpRunTimeoutMs}ms`,
	);
	const warmupSourceCode = await buildWarmUpSourceCode();
	const transformed = await dispatcher.queueDispatcherTransform(warmupSourceCode, librarySourceRoot, false, "", false);
	if (transformed.exitCode !== 0) {
		throw new Error(`[WarmUp] transform failed: ${firstLines(transformed.diagnostics, MAX_DIAGNOSTIC_LINES) || "unknown error"}`);
	}
	const warmupEntry = await compiler.getCompiledEntry(transformed.sourceCode);
	if (warmupEntry.status !== "compiled") {
		throw new Error(`[WarmUp] compile failed: ${firstLine(warmupEntry.error) || "unknown error"}`);
	}
	for (let i = 1; i <= RUNNER_CONFIG.warmUpRepeatCount; i++) {
		const result = await dispatcher.queueDispatcherRun(warmupEntry, RUNNER_CONFIG.warmUpStdin, {timeoutMs: RUNNER_CONFIG.warmUpRunTimeoutMs});
		if (result.timedOut) {
			throw new Error(`[WarmUp] run ${i}/${RUNNER_CONFIG.warmUpRepeatCount} timeout ${RUNNER_CONFIG.warmUpRunTimeoutMs}ms`);
		}
		if (result.exitCode !== 0) {
			const err = firstLine(result.stderr);
			throw new Error(`[WarmUp] run ${i}/${RUNNER_CONFIG.warmUpRepeatCount} runtime error${err ? `: ${logging.trimForLog(err)}` : ""}`);
		}
		logging.logInfo(`[WarmUp] run ${i}/${RUNNER_CONFIG.warmUpRepeatCount} done ${result.time}ms`);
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
