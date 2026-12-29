// CLI（サーバーを含む）を、実行した OS 用の実行ファイルにする。
// bun compile は、コードを事前に機械語にし、使わない Bun の機能を除く。ほかの OS 用には作れない。
// 使い方：bun scripts/build-executable.ts <出力先> [--embed]
//   --embed は、常駐 JVM の jar、WarmUp.java、計測用の起動プログラム（Linux だけ）を埋め込む。
//   埋め込むと、実行する先に javac も C コンパイラも要らない。作るときは javac と jar、Linux では cc も PATH に要る。
//   環境変数 JAVAC で、使う javac を選べる。

import {spawnSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {parseArgs} from "node:util";
import {EMBEDDED_FILES} from "../src/daemon/embedded";

const RUNNER_DIR = path.dirname(import.meta.dirname);
const EMBED_DIR = path.join(RUNNER_DIR, "..", "out", "embed");
const CLASSES_DIR = path.join(EMBED_DIR, "classes");
const JAVA_SOURCE_DIR = path.join(RUNNER_DIR, "java", "src");
// 常駐 JVM のクラスは、提出先と同じ Java のバージョンで動くように作る。
const JAVA_RELEASE = "24";

const {values: {embed}, positionals: [outfile]} = parseArgs({options: {embed: {type: "boolean", default: false}}, allowPositionals: true});
if (outfile === undefined) {
	console.error("Usage: bun scripts/build-executable.ts <output file> [--embed]");
	process.exit(1);
}

/** コマンドを EMBED_DIR で実行する。失敗したら終了する。 */
function run(command: string, args: string[]): void {
	const result = spawnSync(command, args, {cwd: EMBED_DIR, stdio: "inherit"});
	if (result.status !== 0) {
		console.error(`Failed: ${command} ${args.join(" ")}`);
		process.exit(result.status ?? 1);
	}
}

/** 埋め込むファイルを EMBED_DIR に作り、その名前を返す。サーバーは EMBEDDED_FILES の名前で探す。 */
function createEmbeddedFiles(): string[] {
	const {dispatcherJar, launcher, warmUpSource} = EMBEDDED_FILES;
	const sources = fs.readdirSync(JAVA_SOURCE_DIR)
		.filter(name => name.endsWith(".java") && name !== "WarmUp.java")
		.map(name => path.join(JAVA_SOURCE_DIR, name));
	run(process.env.JAVAC ?? "javac", ["--release", JAVA_RELEASE, "-encoding", "UTF-8", "-g", "-d", CLASSES_DIR, ...sources]);
	run("jar", ["--create", "--file", dispatcherJar, "-C", CLASSES_DIR, "."]);
	fs.copyFileSync(path.join(JAVA_SOURCE_DIR, "WarmUp.java"), path.join(EMBED_DIR, warmUpSource));
	if (process.platform !== "linux") return [dispatcherJar, warmUpSource];
	run("cc", ["-O2", "-static", "-o", launcher, path.join(RUNNER_DIR, "native", "launcher.c")]);
	return [dispatcherJar, warmUpSource, launcher];
}

fs.rmSync(EMBED_DIR, {recursive: true, force: true});
fs.mkdirSync(CLASSES_DIR, {recursive: true});
run(process.execPath, [
	"compile",
	"--trim",
	// 解答のフォルダにある .env と bunfig.toml を読まない。
	"--no-compile-autoload-dotenv",
	"--no-compile-autoload-bunfig",
	path.join(RUNNER_DIR, "src", "cli", "index.ts"),
	// 埋め込んだファイルの名前は、作業フォルダからの相対パスになる。
	...(embed ? createEmbeddedFiles() : []).map(name => `--asset=${name}`),
	`--outfile=${path.resolve(outfile)}`,
]);
