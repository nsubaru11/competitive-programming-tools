import {once} from "node:events";
import {AppError} from "@cp-tools/shared";
import * as config from "../config";
import {prepareLibrarySourceRoot, resolveLibrarySourceRoot} from "../javaLibrary/prepare";
import {migrateFromEarlierVersions} from "../migration";
import {getRunnerStatus} from "../runnerClient";
import {checkForUpdate, shouldCheckForUpdate} from "../update/check";
import * as color from "../utils/color";
import * as filesystem from "../utils/filesystem";
import {logger} from "../utils/logging";
import {VERSION} from "../version";
import {CommandEngine} from "./commandEngine";
import * as dispatcher from "./dispatcher";
import {EMBEDDED_FILES, extractEmbeddedFile} from "./embedded";
import {setCommandEngine, setLanguages} from "./execution";
import {headerUnitArguments, headerUnitKey, pruneHeaderUnits} from "./headerUnit";
import * as javaTools from "./javaTools";
import {resolveLanguages} from "./languages";
import {ALLOWED_ORIGIN_HOSTS} from "./origin";
import {ensureLauncher, stopRunningProcesses} from "./processRunner";
import {createRunnerServer} from "./server";
import {warmUpDispatcher} from "./warmUp";

// 待ち受けポートを確保したプロセスだけが作業フォルダを準備する。
let ready = false;
let stopping = false;
const server = createRunnerServer(() => shutdown("api"), () => ready);

/** 設定から使える言語を決め、コマンドで動かす言語の実行環境を用意する。 */
async function prepareLanguages(): Promise<void> {
	const resolved = resolveLanguages(config.SETTINGS, javaTools.RUNNER_LABEL, config.resolveConfiguredPath, process.platform === "linux");
	setLanguages(resolved.languages, resolved.skipped);
	logger.info(`Languages: ${resolved.languages.map(({name}) => name).join(", ")}`);
	for (const {name, reason} of resolved.skipped) {
		logger.warn(`Language "${name}" is not available: ${reason}.`);
	}
	const commandLanguages = resolved.languages.flatMap(({command}) => (command === null ? [] : [command]));
	if (commandLanguages.length === 0) return;

	// 配布用の実行ファイルには、ビルドした起動プログラムを埋め込んである。無ければ C か C++ のコンパイラでビルドする。
	const compilerCandidates = ["cc", "gcc", ...commandLanguages.map(({command}) => command).filter(command => /(?:cc|\+\+|clang)[^/]*$/.test(command))];
	const launcher = await extractEmbeddedFile(EMBEDDED_FILES.launcher, config.RUNNER_CONFIG.launcherFile, 0o755)
		?? await ensureLauncher(config.RUNNER_CONFIG.launcherSourceFile, config.RUNNER_CONFIG.launcherFile, compilerCandidates);
	if (launcher === null) {
		logger.warn("No C compiler was found, so memory is measured less precisely: values below about 20 MB are not reliable. Install gcc to fix this.");
	}
	const engine = new CommandEngine({
		rootDir: config.RUNNER_CONFIG.programRootDir,
		headerUnitCacheDir: config.RUNNER_CONFIG.headerUnitCacheDir,
		compileTimeoutMs: config.RUNNER_CONFIG.compileTimeoutMs,
		runTimeoutMs: config.RUNNER_CONFIG.runTimeoutMs,
		outputLimitBytes: config.RUNNER_CONFIG.outputLimitBytes,
		maxPrograms: config.RUNNER_CONFIG.maxCacheSize,
		maxParallelRuns: config.RUNNER_CONFIG.maxParallelRuns,
		launcher,
		logger,
	});
	setCommandEngine(engine);
	const headerUnitLanguages = commandLanguages.filter(({setup}) => setup === "builtin:gcc-header-unit");
	const activeUnits = new Set<string>();
	for (const language of headerUnitLanguages) {
		for (const debug of [true, false]) {
			const args = headerUnitArguments(engine.compileTemplate(language, debug) ?? []);
			activeUnits.add(headerUnitKey(args, language.compileSearchPath));
		}
	}
	pruneHeaderUnits(config.RUNNER_CONFIG.headerUnitCacheDir, activeUnits);
	await Promise.all(commandLanguages.map(language => engine.warmUp(language)));
}

async function prepareJava(): Promise<void> {
	filesystem.ensureDirectory(config.RUNNER_CONFIG.dispatcherBuildDir);
	await dispatcher.ensureDispatchersReady();
	await warmUpDispatcher(resolveLibrarySourceRoot());
}

async function bootstrap(autoStart: boolean) {
	migrateFromEarlierVersions(logger);
	if (javaTools.JAVA_VERSION === "Unknown") {
		throw new AppError("environment", `Java was not found: ${javaTools.JAVA_PATH}`, {
			hint: `Install JDK 24 or later, or write its java command in "languages.java.command" of ${config.SETTINGS_FILE}.`,
		});
	}
	filesystem.ensureDirectory(config.RUNNER_CONFIG.baseDir);
	filesystem.ensureDirectory(config.RUNNER_CONFIG.compileRootDir);
	const libraryRoots = await prepareLibrarySourceRoot();
	logger.info(`Settings file: ${config.SETTINGS_FILE}`);
	logger.debug(`Local Runner base directory: ${config.RUNNER_CONFIG.baseDir}`);
	if (libraryRoots.source === null) {
		const configured = config.SETTINGS.languages.java.library;
		logger.warn(configured
			? `Java library not found: ${configured}. Starting without it. To set it again, run lr setlib <path>.`
			: "Java library is not set. Starting without it. To use one, run lr setlib <path>.");
	} else {
		logger.info(`Library source: ${libraryRoots.source}`);
		logger.debug(`Prepared library source: ${libraryRoots.prepared}`);
	}
	logger.info(`Log file: ${config.LOG_FILE_PATH}`);
	logger.debug(`Log rotation size: ${config.RUNNER_CONFIG.maxLogFileSize} bytes`);
	if (javaTools.OLD_JAVA_MESSAGE !== null) {
		logger.warn(javaTools.OLD_JAVA_MESSAGE);
	} else if (javaTools.JAVA_VERSION !== config.TARGET_JAVA_VERSION) {
		logger.warn(`Java ${javaTools.JAVA_VERSION} differs from the submission target Java ${config.TARGET_JAVA_VERSION}.`);
	}
	logger.debug(`Output limit: ${config.RUNNER_CONFIG.outputLimitBytes} bytes`);
	dispatcher.logCaptureAndBodySizeBalance();
	if (process.platform === "linux" && config.RUNNER_CONFIG.baseDir.startsWith("/dev/shm")) {
		logger.debug("Using /dev/shm for low-latency compile cache.");
	}
	await Promise.all([prepareLanguages(), prepareJava()]);
	if (stopping) return;
	ready = true;
	const {host, port} = config.RUNNER_CONFIG;
	const message = "✓ Local Runner server is ready:";
	const link = `http://${host}:${port}`;
	logger.info(color.supportsRunnerColor() ? `${color.ANSI.GREEN}${message}${color.ANSI.RESET} ${color.ANSI.CYAN}${link}${color.ANSI.RESET}` : `${message} ${link}`);
	logger.info(`Allowed browser origins: ${[...ALLOWED_ORIGIN_HOSTS, ...config.SETTINGS.server.extraOrigins].join(", ")}`);
	logger.info(`Runner label: ${javaTools.RUNNER_LABEL}`);
	if (shouldCheckForUpdate(config.SETTINGS, autoStart)) void checkForUpdate(config.SETTINGS.update.repository, VERSION, logger);
}

function shutdown(signal: string) {
	if (stopping) return;
	stopping = true;
	ready = false;
	logger.info(`Shutting down Local Runner server (${signal})...`);
	dispatcher.stopDispatchers();
	server.close(() => {
		process.exit(0);
	});
	// 接続が残っていても確実にプロセスを終了させる保険。
	setTimeout(() => process.exit(0), 1500).unref();
}

/** 続けられない失敗を記録して終わる。記録しないと、窓の無い起動では理由がどこにも残らない。 */
function stopByError(error: unknown): never {
	logger.fatal("Local Runner stopped by an unexpected error", error);
	process.exit(1);
}

/**
 * サーバーを起動する。入口は、ソースから動かすときの daemon/main.ts と、CLI の daemon コマンド。
 * 1つの実行ファイルにまとめると、どのモジュールでも import.meta.url が同じになるので、直接実行されたかでは決めない。
 */
export async function startServer(autoStart: boolean): Promise<void> {
	process.on("SIGINT", () => shutdown("SIGINT"));
	process.on("SIGTERM", () => shutdown("SIGTERM"));
	process.on("exit", () => {
		dispatcher.stopDispatchers();
		stopRunningProcesses();
	});
	process.on("uncaughtException", stopByError);
	process.on("unhandledRejection", stopByError);
	try {
		const listening = once(server, "listening");
		server.listen({host: config.RUNNER_CONFIG.host, port: config.RUNNER_CONFIG.port, exclusive: true});
		await listening;
		server.on("error", error => {
			stopByError(error);
		});
		await bootstrap(autoStart);
		await once(server, "close");
	} catch (error) {
		if (stopping) return;
		const portInUse = !server.listening && (error as NodeJS.ErrnoException).code === "EADDRINUSE";
		// 同時に起動しても、先に待ち受けた Local Runner だけが準備を進める。
		if (portInUse && await getRunnerStatus(config.SETTINGS.server.startTimeoutMs)) return;
		logger.fatal("Could not start Local Runner", portInUse
			? new AppError("environment", `Port ${config.RUNNER_CONFIG.port} is used by another program.`, {
				hint: `Stop that program, or change "server.port" in ${config.SETTINGS_FILE}.`,
				cause: error,
			})
			: error);
		process.exit(1);
	}
}
