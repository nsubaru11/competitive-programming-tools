import {createHash} from "node:crypto";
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
	const read = (file: string) => {
		if (!fs.lstatSync(file, {throwIfNoEntry: false})?.isFile()) return undefined;
		return fs.readFileSync(file, "utf8").replaceAll("\r\n", "\n");
	};
	const wrappers: string[] = [];
	for (const name of LEGACY_WRAPPERS) {
		const file = path.join(binDir, `${name}.cmd`);
		const expected = name === "update" ? '@"%~dp0local-runner.exe" update %*' : `@call "%~dp0_runner.cmd" ${name} %*`;
		const text = read(file);
		if (text === expected || text === expected + "\n") wrappers.push(file);
	}
	// 2.1.1 と 2.1.2 の _runner.cmd。改行を LF にそろえた内容全体で比較する。
	const runner = path.join(binDir, "_runner.cmd");
	const content = read(runner);
	if (content && createHash("sha256").update(content).digest("hex") === "c3c855d1f1dd8116408e9002afe58a1382ea753058f5b5dae8fcc80c9f18e3c8") {
		wrappers.push(runner);
	}
	return wrappers;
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
