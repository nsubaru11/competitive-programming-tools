import {afterEach, beforeEach, describe, expect, test} from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {legacyFiles, legacyWrappers, removeLegacyFiles} from "./files";

let dir: string;

beforeEach(() => {
	dir = fs.mkdtempSync(path.join(os.tmpdir(), "local-legacy-"));
});

afterEach(() => {
	fs.rmSync(dir, {recursive: true, force: true});
});

describe("legacyFiles", () => {
	test("作業フォルダは、Linux では /dev/shm、ほかでは一時フォルダの中を指す", () => {
		expect(legacyFiles("linux", "/home/me", "/tmp")).toEqual(["/dev/shm/atcoder-local-runner", path.join("/home/me", ".atcoder", "runner-autostart.log")]);
		expect(legacyFiles("win32", "/home/me", "/temp")).toContain(path.join("/temp", "atcoder-local-runner"));
	});
});

describe("removeLegacyFiles", () => {
	test("残っているものだけを消して返し、隣のファイルには触れない", () => {
		const workDir = path.join(dir, "atcoder-local-runner");
		fs.mkdirSync(path.join(workDir, "compiled"), {recursive: true});
		fs.writeFileSync(path.join(workDir, "compiled", "Main.class"), "");
		const log = path.join(dir, ".atcoder", "runner-autostart.log");
		const session = path.join(dir, ".atcoder", "session.txt");
		fs.mkdirSync(path.dirname(log));
		fs.writeFileSync(log, "");
		fs.writeFileSync(session, "");
		const missing = path.join(dir, "missing");

		expect(removeLegacyFiles([workDir, log, missing])).toEqual([workDir, log]);
		expect(fs.existsSync(workDir)).toBe(false);
		expect(fs.existsSync(log)).toBe(false);
		expect(fs.existsSync(session)).toBe(true);
		expect(removeLegacyFiles([workDir, log, missing])).toEqual([]);
	});
});

describe("legacyWrappers", () => {
	test("以前のコマンドを呼ぶ独自の起動スクリプトは残す", () => {
		fs.writeFileSync(path.join(dir, "_runner.cmd"), '@"%~dp0local-runner.exe" %*');
		fs.writeFileSync(path.join(dir, "test.cmd"), '@call "%~dp0_runner.cmd" test --lang java %*');
		fs.writeFileSync(path.join(dir, "update.cmd"), '@"%~dp0local-runner.exe" update --check');
		expect(legacyWrappers(dir)).toEqual([]);
	});

	test("以前の配布物の起動スクリプトだけを選び、同じ名前でも中身が違うファイルは残す", () => {
		fs.writeFileSync(path.join(dir, "test.cmd"), '@call "%~dp0_runner.cmd" test %*');
		fs.writeFileSync(path.join(dir, "_runner.cmd"), [
			"@echo off",
			"setlocal",
			"",
			"rem Resolve paths.",
			"for %%I in (\"%~dp0..\") do set \"BASE_DIR=%%~fI\"",
			"for %%I in (\"%BASE_DIR%\\..\") do set \"PROJECT_ROOT_DIR=%%~fI\"",
			"set \"LOCAL_RUNNER_PROJECT_ROOT=%PROJECT_ROOT_DIR%\"",
			"set \"CLI_BIN=%BASE_DIR%\\bin\\local-runner.exe\"",
			"",
			"rem Launch the CLI.",
			"if exist \"%CLI_BIN%\" (",
			"\t\"%CLI_BIN%\" %*",
			") else (",
			"\tbun \"%BASE_DIR%\\src\\cli\\index.ts\" %*",
			")",
			"",
			"exit /b %errorlevel%",
			"",
		].join("\r\n"));
		fs.writeFileSync(path.join(dir, "update.cmd"), '@"%~dp0local-runner.exe" update %*');
		fs.writeFileSync(path.join(dir, "run.cmd"), '@echo custom\r\n@call "%~dp0_runner.cmd" run %*');
		fs.writeFileSync(path.join(dir, "lr.cmd"), "local-runner.exe");

		expect(legacyWrappers(dir)).toEqual([path.join(dir, "test.cmd"), path.join(dir, "update.cmd"), path.join(dir, "_runner.cmd")]);
	});
});
