// 配布用のフォルダを out/local-runner/competitive-programming-tools に作る。zip にするのは Release のワークフロー。
// 実行ファイルは OS ごとに作るので、先に Windows で bun run package:windows を実行し、
// できた out/windows/local-runner.exe を、これを実行する Linux の同じ場所に置く。
// Linux 用の実行ファイルは、ここで scripts/build-executable.ts が作る。javac、jar、cc が PATH に要る。

import {spawnSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const RUNNER_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TOOLS_DIR = path.dirname(RUNNER_DIR);
const OUT_DIR = path.join(TOOLS_DIR, "out", "local-runner");
const PACKAGE_DIR = path.join(OUT_DIR, "competitive-programming-tools");
const BIN_DIR = path.join(PACKAGE_DIR, "local-runner", "bin");
const WINDOWS_EXECUTABLE = path.join(TOOLS_DIR, "out", "windows", "local-runner.exe");

/** 同梱物の表示。release から、配布物の最上位に写す。 */
const NOTICE_FILES = ["THIRD_PARTY_NOTICES.md", "licenses/COMPONENTS.md", "licenses/LICENSES.txt"];

/** コマンドの出力の1行目。 */
function firstLine(command: string, args: string[]): string {
	return spawnSync(command, args, {cwd: RUNNER_DIR, encoding: "utf8"}).stdout.split("\n")[0]!.trim();
}

/** tools からの相対パスのファイルを、配布物の target へ写す。 */
function copy(relativePath: string, target = relativePath) {
	const destination = path.join(PACKAGE_DIR, target);
	fs.mkdirSync(path.dirname(destination), {recursive: true});
	fs.copyFileSync(path.join(TOOLS_DIR, relativePath), destination);
}

if (process.platform !== "linux") {
	console.error("Run this script on Linux (WSL). On Windows, only the executable for Windows can be built: bun run --cwd local-runner package:windows");
	process.exit(1);
}
if (!fs.existsSync(WINDOWS_EXECUTABLE)) {
	console.error(`${WINDOWS_EXECUTABLE} was not found. Run on Windows first: bun run --cwd local-runner package:windows`);
	process.exit(1);
}

// 実行ファイルに入る Bun と、同梱物の一覧（scripts/collect-licenses.ts が作る）の Bun を揃える。
const listed = /Bun (\S+) の実行ファイル/.exec(fs.readFileSync(path.join(RUNNER_DIR, "release", "licenses", "COMPONENTS.md"), "utf8"))?.[1];
if (listed !== process.versions.bun) {
	console.error(`release/licenses is for Bun ${listed}, but this is Bun ${process.versions.bun}. Use the Bun in packageManager, or run scripts/collect-licenses.ts.`);
	process.exit(1);
}

fs.rmSync(OUT_DIR, {recursive: true, force: true});
fs.mkdirSync(BIN_DIR, {recursive: true});
const windowsTarget = path.join(BIN_DIR, "local-runner.exe");
fs.copyFileSync(WINDOWS_EXECUTABLE, windowsTarget);
// Actions の成果物として受け渡すと、実行権限が落ちる。
fs.chmodSync(windowsTarget, 0o755);
const build = spawnSync(process.execPath, [path.join(RUNNER_DIR, "scripts", "build-executable.ts"), path.join(BIN_DIR, "local-runner"), "--embed"], {stdio: "inherit"});
if (build.status !== 0) process.exit(build.status ?? 1);

copy("LICENSE");
copy("local-runner/release/README.md", "README.md");
copy("local-runner/settings.schema.json");
for (const file of NOTICE_FILES) copy(`local-runner/release/${file}`, file);
for (const name of fs.readdirSync(path.join(RUNNER_DIR, "bin"))) {
	if (name.endsWith(".cmd") || name.endsWith(".ps1") || name.endsWith(".sh") || name === "lr") copy(`local-runner/bin/${name}`);
}

const version = (JSON.parse(fs.readFileSync(path.join(RUNNER_DIR, "package.json"), "utf8")) as {version: string}).version;
fs.writeFileSync(path.join(PACKAGE_DIR, "licenses", "BUILD.txt"), [
	`Local Runner: ${version} (${firstLine("git", ["rev-parse", "HEAD"])})`,
	`Bun: ${Bun.version_with_sha}`,
	`C compiler: ${firstLine("cc", ["--version"])}`,
	`glibc: ${firstLine("ldd", ["--version"])}`,
	"",
].join("\n"));

// アンインストーラーは名指ししたファイルだけを消すので、配布物に足したファイルの書き漏れを見つける。
const uninstaller = fs.readFileSync(path.join(BIN_DIR, "uninstall.ps1"), "utf8");
const unlisted = fs.readdirSync(PACKAGE_DIR, {recursive: true, withFileTypes: true})
	.filter(entry => entry.isFile())
	.map(entry => path.relative(PACKAGE_DIR, path.join(entry.parentPath, entry.name)).replaceAll("/", "\\"))
	.filter(file => !uninstaller.includes(`"${file}"`));
if (unlisted.length > 0) {
	console.error(`Add these files to bin/uninstall.ps1: ${unlisted.join(", ")}`);
	process.exit(1);
}

// 残しておくと、次に置き忘れても古い実行ファイルで続いてしまう。
fs.rmSync(WINDOWS_EXECUTABLE);
console.log(`Packaged Local Runner ${version}: ${PACKAGE_DIR}`);
