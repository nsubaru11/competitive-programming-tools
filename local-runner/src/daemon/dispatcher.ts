import {RUNNER_CONFIG, SETTINGS} from "../config";
import type {CompileEntry, DispatcherRunResult} from "../types";
import {logger} from "../utils/logging";
import {type DispatcherCompileResult, DispatcherProcess, type DispatcherTransformResult, encodeField} from "./dispatcherProcess";
import * as javaTools from "./javaTools";

// 常駐 JVM へのリクエスト。変換とコンパイルの JVM と、解答を実行する JVM を分ける。
// 実行はタイムアウトや中止で JVM ごと止めるので、同じ JVM にすると、作り直しに数秒以上かかるライブラリの索引まで失う。

let classpath: Promise<string> | null = null;

/** 2つの JVM を同時に起動しても、クラスの準備は1回にまとめる。 */
function dispatcherClasspath(): Promise<string> {
	classpath ??= javaTools.prepareDispatcherClasspath().finally(() => {
		classpath = null;
	});
	return classpath;
}

const OPTIONS = {
	launch: async () => ({
		command: javaTools.JAVA_PATH,
		args: ["-cp", await dispatcherClasspath(), "Dispatcher"],
		cwd: RUNNER_CONFIG.dispatcherBuildDir,
		// 常駐 JVM へは、設定から決めた値を環境変数で渡す。
		env: {
			...javaTools.JAVA_ENV,
			LOCAL_RUNNER_JAVAC_RELEASE: javaTools.JAVAC_RELEASE,
			LOCAL_RUNNER_RUN_STACK_BYTES: String(RUNNER_CONFIG.runStackBytes),
			LOCAL_RUNNER_CAPTURE_LIMIT_BYTES: String(RUNNER_CONFIG.outputLimitBytes),
			LOCAL_RUNNER_LIBRARY_LAST: SETTINGS.languages.java.libraryLast.join(","),
		},
	}),
	startupTimeoutMs: RUNNER_CONFIG.dispatcherStartupTimeoutMs,
	startupHint: javaTools.OLD_JAVA_MESSAGE,
};

/** 変換とコンパイル。ライブラリの索引を持つ。 */
const compileProcess = new DispatcherProcess(OPTIONS);
/** 解答の実行。 */
const runProcess = new DispatcherProcess(OPTIONS);

/** 常駐 JVM が2つとも起動中かどうか（status 表示用）。 */
export function areDispatchersRunning(): boolean {
	return compileProcess.isRunning && runProcess.isRunning;
}

export async function ensureDispatchersReady(): Promise<void> {
	await Promise.all([compileProcess.ensureReady(), runProcess.ensureReady()]);
}

export function stopDispatchers(): void {
	compileProcess.stop();
	runProcess.stop();
}

export function logCaptureAndBodySizeBalance(): void {
	if (RUNNER_CONFIG.maxBodySize < RUNNER_CONFIG.outputLimitBytes) {
		logger.warn(
			`"run.outputLimitMb" (${SETTINGS.run.outputLimitMb} MB) is larger than the limit of an input (${RUNNER_CONFIG.maxBodySize / (1024 * 1024)} MB). An output over that limit cannot be used as an input.`,
		);
	}
}

/** コンパイル済みの解答を実行する。signal が中断されたら、実行を止めて CanceledError を投げる。 */
export async function queueDispatcherRun(
	entry: CompileEntry,
	standardInput: string,
	{timeoutMs = RUNNER_CONFIG.runTimeoutMs, signal}: {timeoutMs?: number; signal?: AbortSignal | undefined} = {},
): Promise<DispatcherRunResult> {
	let startedAt = Date.now();
	const result = await runProcess.request("run", {
		fields: [encodeField(entry.classDir), encodeField(entry.mainClass), encodeField(standardInput)],
		timeoutMs,
		timedOut: () => ({
			kind: "run",
			timedOut: true,
			error: `Execution timed out after ${timeoutMs}ms.`,
		}),
		onSend: () => {
			startedAt = Date.now();
		},
		signal,
	});
	return {...result, startedAt};
}

export function queueDispatcherCompile(
	sourceFile: string,
	classDir: string,
	timeoutMs = RUNNER_CONFIG.compileTimeoutMs,
): Promise<DispatcherCompileResult> {
	return compileProcess.request("compile", {
		fields: [encodeField(sourceFile), encodeField(classDir)],
		timeoutMs,
		timedOut: () => ({
			kind: "compile",
			exitCode: 1,
			diagnostics: `Compilation timed out after ${timeoutMs}ms.`,
			requiresIsolation: false,
			timedOut: true,
		}),
	});
}

/** 提出用のソースへの変換を、コンパイル用の常駐 JVM に頼む。validate が真なら、変換したソースの名前解決も確かめる。 */
export function queueDispatcherTransform(
	sourceCode: string,
	librarySourceRoot: string,
	debug: boolean,
	/** デバッグの有無に合わせて書き換えるフィールドの名前。空なら書き換えない。 */
	debugFlag: string,
	validate = true,
	timeoutMs = RUNNER_CONFIG.compileTimeoutMs,
): Promise<DispatcherTransformResult> {
	const flag = (value: boolean) => (value ? "1" : "0");
	return compileProcess.request("transform", {
		fields: [encodeField(sourceCode), encodeField(librarySourceRoot), flag(debug), encodeField(debugFlag), flag(validate)],
		timeoutMs,
		timedOut: () => ({
			kind: "transform",
			exitCode: 1,
			sourceCode,
			inlinedClasses: [],
			diagnosticItems: [],
			diagnostics: `Transformation timed out after ${timeoutMs}ms.`,
			timedOut: true,
		}),
	});
}
