import fs from "node:fs";
import path from "node:path";
import type {LocalRunnerRunResponse} from "@cp-tools/shared";
import * as config from "../config";
import type {CompileEntry} from "../types";
import * as filesystem from "../utils/filesystem";
import * as formatter from "../utils/formatter";
import {md5} from "../utils/hash";
import {PreparationTimeoutError} from "../utils/interruption";
import * as logging from "../utils/logging";
import * as dispatcher from "./dispatcher";
import {JAVA_ENV, JAVA_PATH, JAVA_VERSION} from "./javaTools";
import {runCommand} from "./processRunner";
import {isProgramId, ProgramCache} from "./programCache";

/** 失敗した結果か、成功してクラスのファイルが残っている結果なら、そのまま使える。 */
function hasClassFile(entry: CompileEntry): boolean {
	return entry.status === "error" || fs.existsSync(path.join(entry.classDir, `${entry.mainClass}.class`));
}

const compileCache = new ProgramCache<CompileEntry>({
	limit: () => config.RUNNER_CONFIG.maxCacheSize,
	usable: hasClassFile,
	evict: entry => filesystem.removeDirectory(entry.rootDir),
});

function hashCode(sourceCode: string) {
	const digest = md5(`java=${JAVA_VERSION}\nencoding=UTF-8\n${sourceCode}`);
	return `${sourceCode.length.toString(16)}-${digest}`;
}

export function getProgramId(sourceCode: string): string {
	return hashCode(sourceCode);
}

function isolationMarkerPath(rootDir: string) {
	return path.join(rootDir, ".isolation");
}

// バイトコード検査の結果をディスクに残し、再起動後のキャッシュヒットでも一貫して使えるようにする。
// コンパイルが最後まで終わった印も兼ねる。書けなければ、再起動の後にコンパイルし直す。
function writeIsolationMarker(rootDir: string, requiresIsolation: boolean) {
	try {
		fs.writeFileSync(isolationMarkerPath(rootDir), requiresIsolation ? "1" : "0", "utf8");
	} catch {
	}
}

/**
 * 作業フォルダに残っている、同じソースのコンパイルの結果。無ければ null。
 * 書き込みの途中で JVM が止まると、クラスの一部だけが残る。そのフォルダには印が無いので使わない。
 */
export function findCompiledProgram(rootDir: string, sourceCode: string): {readonly requiresIsolatedProcess: boolean} | null {
	try {
		if (!fs.existsSync(path.join(rootDir, "classes", "Main.class"))) return null;
		if (fs.readFileSync(path.join(rootDir, "Main.java"), "utf8") !== sourceCode) return null;
		const marker = fs.readFileSync(isolationMarkerPath(rootDir), "utf8").trim();
		return marker === "0" || marker === "1" ? {requiresIsolatedProcess: marker === "1"} : null;
	} catch {
		return null;
	}
}

async function compileSource(sourceCode: string, hash: string): Promise<CompileEntry> {
	filesystem.ensureDirectory(config.RUNNER_CONFIG.compileRootDir);
	const rootDir = path.join(config.RUNNER_CONFIG.compileRootDir, hash);
	const classDir = path.join(rootDir, "classes");
	const sourceFile = path.join(rootDir, "Main.java");
	const classFile = path.join(classDir, "Main.class");

	const existing = findCompiledProgram(rootDir, sourceCode);
	if (existing) {
		logging.logInfo(formatter.formatCompileSummary("java", "CACHED", hash));
		return {rootDir, classDir, mainClass: "Main", ...existing, status: "compiled", error: null};
	}

	filesystem.removeDirectory(rootDir);
	filesystem.ensureDirectory(classDir);
	fs.writeFileSync(sourceFile, sourceCode, "utf8");

	// 常駐 Dispatcher 内の javac でコンパイルし、外部 javac の JVM 起動コストを回避する。
	const compileStart = Date.now();
	const compileResult = await dispatcher.queueDispatcherCompile(sourceFile, classDir);
	const compiled = compileResult.exitCode === 0 && fs.existsSync(classFile);
	const errorText = compileResult.diagnostics;
	const requiresIsolation = !!compileResult.requiresIsolation;
	const compileTime = Date.now() - compileStart;

	if (compiled) {
		logging.logInfo(formatter.formatCompileSummary("java", "OK", hash, compileTime));
		writeIsolationMarker(rootDir, requiresIsolation);
		return {
			rootDir,
			classDir,
			mainClass: "Main",
			requiresIsolatedProcess: requiresIsolation,
			status: "compiled",
			error: null,
		};
	}

	logging.logWarn(formatter.formatCompileSummary("java", "NG", hash, compileTime));
	if (compileResult.timedOut) throw new PreparationTimeoutError(errorText);
	return {
		rootDir,
		classDir,
		mainClass: "Main",
		requiresIsolatedProcess: false,
		status: "error",
		error: errorText || "Compilation failed.",
	};
}

/** コンパイルキャッシュの現在のエントリ数（status 表示用）。 */
export function getCompileCacheSize(): number {
	return compileCache.size;
}

/** ソースのコンパイル結果。覚えていても、作業フォルダのクラスが消えていればコンパイルし直す。 */
export function getCompiledEntry(sourceCode: string): Promise<CompileEntry> {
	const hash = hashCode(sourceCode);
	return compileCache.get(hash, () => compileSource(sourceCode, hash), () => logging.logInfo(formatter.formatCompileSummary("java", "CACHED", hash)));
}

/**
 * programId のコンパイル済みのクラスが残っているか。追い出しや作業フォルダの削除で消えていれば false。
 * root は作業フォルダの場所で、テストのために変えられる。
 */
export function hasCompiledProgram(programId: string, root = config.RUNNER_CONFIG.compileRootDir): boolean {
	if (!isProgramId(programId)) return false;
	return fs.existsSync(path.join(root, programId, "classes", "Main.class"));
}

/** 実行の間はクラスを保持する。メモリに無ければ、作業フォルダのソースから復元する。 */
export function withCompiledProgram<R>(programId: string, run: (entry: CompileEntry) => Promise<R>): Promise<R | null> {
	return compileCache.use(programId, run, () => restoreCompiledEntry(programId));
}

async function restoreCompiledEntry(programId: string): Promise<CompileEntry | null> {
	if (!isProgramId(programId)) return null;

	const sourceFile = path.join(config.RUNNER_CONFIG.compileRootDir, programId, "Main.java");
	try {
		const sourceCode = fs.readFileSync(sourceFile, "utf8");
		if (hashCode(sourceCode) !== programId) return null;
		return await getCompiledEntry(sourceCode);
	} catch {
		return null;
	}
}

/** コンパイルしたクラスを、使い捨ての JVM で実行する。常駐 JVM の中で動かすと、JVM を壊すおそれのある解答に使う。 */
export async function runCodeInIsolatedJvm(entry: CompileEntry, standardInput: string, signal?: AbortSignal): Promise<LocalRunnerRunResponse> {
	const result = await runCommand(
		// 常駐 JVM と同じスタックと最適化で動かし、実行経路によって結果が変わらないようにする。
		[JAVA_PATH, `-Xss${config.RUNNER_CONFIG.runStackBytes}`, "-cp", entry.classDir, entry.mainClass],
		{
			cwd: entry.rootDir,
			env: JAVA_ENV,
			stdin: standardInput,
			timeoutMs: config.RUNNER_CONFIG.runTimeoutMs,
			outputLimitBytes: config.RUNNER_CONFIG.outputLimitBytes,
			...(signal && {signal}),
		},
	);
	return {
		status: result.timedOut ? "timeLimitExceeded" : (result.exitCode === 0 ? "success" : "runtimeError"),
		exitCode: result.timedOut ? 124 : result.exitCode,
		stdout: result.stdout,
		stderr: result.timedOut ? (`Execution timed out after ${config.RUNNER_CONFIG.runTimeoutMs}ms.\n${result.stderr}`).trim() : result.stderr,
		time: result.timedOut ? config.RUNNER_CONFIG.runTimeoutMs : result.timeMs,
		stdoutTruncated: result.stdoutTruncated,
		stderrTruncated: result.stderrTruncated,
		memory: 0,
	};
}
