import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * 以前のバージョンが作り、今は使わないファイルとフォルダ。
 * 置き場所や名前を変えたら、古い場所をここに足す。
 */
export function legacyFiles(platform = process.platform, homeDir = os.homedir(), tempDir = os.tmpdir()): string[] {
	return [
		// 作業フォルダ(1.0.0 で local-runner に改名)
		platform === "linux" ? "/dev/shm/atcoder-local-runner" : path.join(tempDir, "atcoder-local-runner"),
		// WSL の中の CLI が書いた自動起動の記録(1.0.0 で ~/.cache/competitive-programming/local-runner へ移動)
		path.join(homeDir, ".atcoder", "runner-autostart.log"),
	];
}

/** 3.0.0 で lr にまとめる前の、コマンドごとの起動スクリプト。 */
const LEGACY_WRAPPERS = ["cacheclear", "crosscheck", "localtest", "run", "serve", "setheader", "setlib", "setsession", "settings", "status", "stop", "submit", "test", "toclip", "tomain", "update"];

/**
 * 導入先の bin に残った、以前の起動スクリプト。update は配布物に無いファイルを消さないので、ここで消す。
 * 利用者が置いた同じ名前のファイルを消さないよう、中身が以前の配布物のものだけを選ぶ。
 */
export function legacyWrappers(binDir: string): string[] {
	const contains = (file: string, text: string) => fs.existsSync(file) && fs.readFileSync(file, "utf8").includes(text);
	// update.cmd だけは _runner.cmd を通さず、実行ファイルを直接呼んでいた。
	const marker = (name: string) => name === "update" ? `local-runner.exe" update` : "%~dp0_runner.cmd";
	const wrappers = LEGACY_WRAPPERS.filter((name) => contains(path.join(binDir, `${name}.cmd`), marker(name))).map((name) => path.join(binDir, `${name}.cmd`));
	const runner = path.join(binDir, "_runner.cmd");
	return contains(runner, "local-runner.exe") ? [...wrappers, runner] : wrappers;
}

/** 残っているものを消し、消せたものを返す。消せなければ残し、次の起動でまた試す。 */
export function removeLegacyFiles(targets = legacyFiles()): string[] {
	return targets.filter((target) => {
		if (!fs.existsSync(target)) return false;
		try {
			fs.rmSync(target, {recursive: true, force: true});
			return true;
		} catch {
			return false;
		}
	});
}
