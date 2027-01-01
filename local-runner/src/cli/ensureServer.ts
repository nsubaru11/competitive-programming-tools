import childProcess from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {AppError, errorMessage, sleep} from "@cp-tools/shared";
import {LOG_FILE_PATH, PROJECT_ROOT, SETTINGS, SETTINGS_FILE} from "../config";
import {getRunnerStatus} from "../runnerClient";
import type {RunnerStatusInfo} from "../types";

const READY_TIMEOUT_MS = SETTINGS.server.startTimeoutMs;
const POLL_INTERVAL_MS = 100;
const BIN_DIR = path.join(PROJECT_ROOT, "local-runner", "bin");

/** bash 用シングルクオートエスケープ。 */
function shq(s: string): string {
	return `'${s.replace(/'/g, `'\\''`)}'`;
}

/** 実行ファイルにした CLI ではなく、Bun でソースを動かしているか。 */
function isBunRuntime(): boolean {
	return /^bun(?:\.exe)?$/i.test(path.basename(process.execPath));
}

/**
 * サーバーの起動に Bun が要るか。{@link startServer} と start-local-runner.sh が選ぶ動かし方に合わせる。
 * 配布物の実行ファイルはサーバーを含むので、Bun は要らない。
 */
function serverNeedsBun(): boolean {
	if (process.platform === "win32" && SETTINGS.server.backend === "native") return isBunRuntime();
	return !fs.existsSync(path.join(BIN_DIR, "local-runner"));
}

/** 起動できなかった理由が残る場所。{@link startServer} の起動のしかたごとに違う。 */
function startupLog(): string {
	if (process.platform !== "win32") return `the log: ${path.join(os.homedir(), ".cache", "competitive-programming", "local-runner", "autostart.log")}`;
	return SETTINGS.server.backend === "native" ? `the log: ${LOG_FILE_PATH}` : "the Local Runner window that was opened";
}

/** サーバーに渡す起動の条件。自動で起動したサーバーは、更新を問い合わせない。 */
export function launchFlags(explicit: boolean, offline: boolean): string[] {
	const flags: string[] = [];
	if (!explicit) flags.push("--auto-start");
	if (offline) flags.push("--offline");
	return flags;
}

/**
 * Local Runner サーバーを起動する。
 * Windows: 既定は WSL で起動し、設定の server.backend が native のときだけ Windows の JDK を使う。
 * WSL/Linux 内：setsid でバックグラウンド化し、ログは ~/.cache/competitive-programming/local-runner/autostart.log へ。
 */
function startServer(explicit: boolean): void {
	const flags = launchFlags(explicit, SETTINGS.offline);
	if (process.platform === "win32") {
		if (SETTINGS.server.backend === "native") {
			// Java の有無は、サーバーが設定の languages.java.command で確かめる。
			// 実行ファイルの CLI はサーバーも含むので、自分を daemon で起動する。Bun で動いているときは、その Bun でソースを動かす。
			const args = isBunRuntime() ? [path.join(PROJECT_ROOT, "local-runner", "src", "daemon", "main.ts")] : ["daemon"];
			const child = childProcess.spawn(process.execPath, [...args, ...flags], {
				cwd: PROJECT_ROOT,
				detached: true,
				windowsHide: true,
				stdio: "ignore",
				env: {...process.env, LOCAL_RUNNER_PROJECT_ROOT: PROJECT_ROOT},
			});
			child.unref();
			return;
		}
		// 新しいコンソール窓で wsl を直接起動（PowerShell を介さない）。
		// bash で .sh を実行する（実行権限ビット不要）。cmd /k により .sh 終了後も窓が残り、エラーログを読める。
		// フォルダは引数に入れず作業フォルダで渡す。パスの & などを cmd が命令の区切りと解釈しないようにするため。
		const child = childProcess.spawn(
			"cmd.exe",
			["/c", "start", "Local Runner", "cmd", "/k", "wsl.exe", "--", "bash", "./start-local-runner.sh", ...flags],
			{cwd: BIN_DIR, stdio: "ignore"},
		);
		child.unref();
		return;
	}

	// CLI 自身が WSL/Linux 内の場合：setsid で背景化し、ログはファイルへ。
	const logDir = "$HOME/.cache/competitive-programming/local-runner";
	const inner =
		`mkdir -p ${logDir} && ` +
		`echo "=== autostart $(date) ===" >> ${logDir}/autostart.log && ` +
		`cd ${shq(BIN_DIR)} && chmod +x ./start-local-runner.sh && ` +
		`{ setsid nohup ./start-local-runner.sh ${flags.join(" ")} < /dev/null >> ${logDir}/autostart.log 2>&1 & }`;
	const child = childProcess.spawn("bash", ["-lc", inner], {stdio: "ignore"});
	child.unref();
}

/** CLI が server を叩く前に呼ぶ。未起動なら自動起動して ready まで待つ。 */
export async function ensureLocalRunnerReady(explicit = false): Promise<RunnerStatusInfo> {
	const status = await getRunnerStatus(1500);
	if (status?.status === "running") return status;
	if (!status && !explicit && !SETTINGS.server.autoStart) throw new AppError("environment", 'Local Runner is not running, and "server.autoStart" is off.', {hint: "Start it with lr serve."});

	try {
		if (!status) startServer(explicit);
	} catch (error) {
		throw new AppError("environment", `Could not start Local Runner: ${errorMessage(error)}`, {cause: error});
	}

	const deadline = Date.now() + READY_TIMEOUT_MS;
	while (Date.now() < deadline) {
		await sleep(POLL_INTERVAL_MS);
		const ready = await getRunnerStatus(1500);
		if (ready?.status === "running") {
			console.error("Local Runner is ready.");
			return ready;
		}
	}
	throw new AppError("environment", `Local Runner did not become ready within ${READY_TIMEOUT_MS / 1000}s.`, {
		hint: `See ${startupLog()}. ${serverNeedsBun() ? "Bun and JDK 24 or later are" : "JDK 24 or later is"} required.\n` +
			`  Related settings in ${SETTINGS_FILE}: server.backend, server.startTimeoutMs, languages.java.command`,
	});
}
