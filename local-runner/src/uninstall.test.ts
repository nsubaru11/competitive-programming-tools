import {afterEach, beforeEach, describe, expect, test} from "bun:test";
import {spawnSync} from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// 一時フォルダに作った配布物の写しで、bin/uninstall.cmd を動かす。
// PATH、サーバー、WSL に触れる部分は、記録するだけの関数に置き換える。

const BIN_SOURCE = path.resolve(import.meta.dirname, "../bin");
const script = fs.readFileSync(path.join(BIN_SOURCE, "uninstall.ps1"), "utf8");
const packageFiles = [...script.matchAll(/^\t"([^"]+)"\r?$/gm)].map(([, file]) => file!);

const FAKE_SYSTEM = [
	'function Write-Action([string]$text) { [System.IO.File]::AppendAllText("$env:FAKE_STATE\\actions.txt", "$text`n") }',
	'function Get-UserPath { [System.IO.File]::ReadAllText("$env:FAKE_STATE\\path.txt") }',
	'function Set-UserPath([string]$value) { Write-Action "path"; [System.IO.File]::WriteAllText("$env:FAKE_STATE\\path.txt", $value) }',
	'function Stop-Server([int]$port) { Write-Action "stop $port" }',
	"function Test-Wsl { $true }",
	'function Remove-WslData { Write-Action "wsl"; $global:LASTEXITCODE = 0 }',
].join("\r\n");

let dir: string;
let root: string;
let bin: string;

function write(file: string, content = "x"): void {
	fs.mkdirSync(path.dirname(file), {recursive: true});
	fs.writeFileSync(file, content);
}

const files = (folder: string) => fs.readdirSync(folder, {recursive: true, withFileTypes: true})
	.filter(entry => entry.isFile())
	.map(entry => path.relative(folder, path.join(entry.parentPath, entry.name)))
	.sort();

const read = (name: string) => fs.existsSync(path.join(dir, "state", name)) ? fs.readFileSync(path.join(dir, "state", name), "utf8") : "";

function uninstall(answer: string) {
	return spawnSync("cmd.exe", ["/d", "/c", path.join(bin, "uninstall.cmd")], {
		cwd: dir,
		input: `${answer}\n`,
		encoding: "utf8",
		env: {...process.env, TEMP: path.join(dir, "temp"), FAKE_STATE: path.join(dir, "state")},
	});
}

describe.skipIf(process.platform !== "win32")("uninstall.cmd", () => {
	beforeEach(() => {
		dir = fs.mkdtempSync(path.join(os.tmpdir(), "local-uninstall-"));
		root = path.join(dir, "tools [1]");
		bin = path.join(root, "local-runner", "bin");
		for (const file of packageFiles) write(path.join(root, file));
		const replaced = script.replace(/#region system[\s\S]*?#endregion/, () => FAKE_SYSTEM);
		// 置き換えに失敗した写しを動かすと、利用者の PATH とサーバーに届く
		if (/Registry|SetEnvironmentVariable|Invoke-RestMethod|wsl\.exe|HKCU/.test(replaced)) throw new Error("The system part was not replaced.");
		write(path.join(bin, "uninstall.ps1"), replaced);
		fs.copyFileSync(path.join(BIN_SOURCE, "uninstall.cmd"), path.join(bin, "uninstall.cmd"));
		write(path.join(dir, "temp", "local-runner", "local-runner.log"));
		write(path.join(dir, "temp", "other.txt"));
		write(path.join(dir, "state", "path.txt"), `%USERPROFILE%\\bin;C:\\a;;${bin.toUpperCase()}\\;C:\\b`);
	});

	afterEach(() => fs.rmSync(dir, {recursive: true, force: true}));

	test("一覧のファイルだけを消し、ほかのファイルと PATH のほかの項目を残す", () => {
		const kept = ["local-runner.settings.json", "local-runner.settings.json.bak", "header.txt", "licenses\\mine.txt", "local-runner\\bin\\mine.cmd", "src\\A.java"];
		for (const file of kept) write(path.join(root, file));
		write(path.join(root, "local-runner.settings.json"), '{"server": {"port": 18080}, "headers": {"java": "ヘッダー.txt"}}');
		write(path.join(bin, "local-runner.exe.old"));
		write(path.join(root, ".local-runner-update", "package", "README.md"));
		const result = uninstall("y");
		expect(result.stderr).toBe("");
		expect(result.status).toBe(0);
		expect(files(root)).toEqual(kept.sort());
		expect(files(path.join(dir, "temp"))).toEqual(["other.txt"]);
		expect(read("path.txt")).toBe("%USERPROFILE%\\bin;C:\\a;;C:\\b");
		expect(read("actions.txt")).toBe("stop 18080\npath\nwsl\n");
		expect(result.stdout).toContain(path.join(root, "local-runner.settings.json"));
	}, 30_000);

	test("ほかのファイルが無ければ、フォルダも残さない", () => {
		expect(uninstall("y").status).toBe(0);
		expect(fs.existsSync(root)).toBe(false);
	}, 30_000);

	test.each(["n", ""])("確認に %p と答えたら、何も変えない", answer => {
		const before = [files(dir), read("path.txt")];
		const result = uninstall(answer);
		expect(result.status).toBe(1);
		expect(result.stdout).toContain("Canceled");
		expect([files(dir), read("path.txt")]).toEqual(before);
	}, 30_000);

	test("リポジトリの中では、何も変えずに止まる", () => {
		write(path.join(root, "local-runner", "package.json"));
		const before = [files(dir), read("path.txt")];
		const result = uninstall("y");
		expect(result.status).toBe(1);
		expect(result.stdout).toContain("source repository");
		expect([files(dir), read("path.txt")]).toEqual(before);
	}, 30_000);
});
