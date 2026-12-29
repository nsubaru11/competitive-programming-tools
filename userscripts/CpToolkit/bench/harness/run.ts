import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {closeSync, cpSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync} from "node:fs";
import {createRequire} from "node:module";
import {cpus, release} from "node:os";
import {join, resolve} from "node:path";
import {parseArgs} from "node:util";
import {readSuite, stageSuite, standardSuite, validateCoverage} from "./equivalent.ts";
import {OFFLINE_PAGES, offlineLibrary} from "./offline.ts";
import {BENCH, WORK} from "./paths.ts";
import {filename, isEquivalent, makePlan} from "./plan.ts";
import {hasCompleteTrace} from "./result.ts";

const {values: args, positionals} = parseArgs({
	options: {
		profile: {type: "string", default: "quick"}, before: {type: "string"},
		pages: {type: "string"}, repeats: {type: "string"}, seed: {type: "string", default: process.env.BENCH_SEED ?? "1"},
		id: {type: "string"}, resume: {type: "boolean"}, plan: {type: "boolean"}, quick: {type: "boolean"}, help: {type: "boolean", short: "h"},
		suite: {type: "string"}, recording: {type: "string"},
	},
	allowPositionals: true,
});
if (args.help) {
	console.log("run.sh [--plan] [--profile quick|regression|equivalent|equivalent-full|publication|full] [--suite PATH] [--before REF] [--recording ID] [--pages PAGE,PAGE] [--repeats N] [--seed N] [--id NAME [--resume]] [REF]");
	process.exit(0);
}
if (positionals.length > 1) throw new Error("計測するコミットは1つ指定してください");
const profile = args.quick ? "quick" : args.profile;
if (args.suite && !isEquivalent(profile)) throw new Error("--suite は equivalent または equivalent-full で使います");
const suitePath = isEquivalent(profile) ? resolve(args.suite ?? standardSuite) : null;
const comparison = suitePath ? readSuite(suitePath) : null;
if (profile === "regression" && !args.before) throw new Error("regression には --before REF（変更前のコミット）が必要です");
if (!["regression", "equivalent-full"].includes(profile) && args.before) throw new Error("--before は regression または equivalent-full で使います");
const repeats = args.repeats === undefined ? undefined : Number(args.repeats);
if (repeats !== undefined && (!Number.isInteger(repeats) || repeats < 1 || repeats > 1000)) throw new Error("回数は1〜1000の整数で指定してください");
if (!/^\d+$/.test(args.seed) || Number(args.seed) > 0xffffffff) throw new Error("シードは32ビットの符号なし整数で指定してください");
if (args.resume && !args.id) throw new Error("--resume には前回の --id が必要です");
const id = args.id ?? new Date().toISOString().replace(/[:.]/g, "-");
if (!/^[\w-]{1,90}$/.test(id)) throw new Error("計測 ID は90文字までの英数字、_、- で指定してください");

const git = (...params: string[]) => execFileSync("git", ["-C", BENCH, ...params], {encoding: "utf8"}).trim();
const ref = git("rev-parse", "--verify", "--end-of-options", (positionals[0] ?? "HEAD") + "^{commit}");
const before = args.before ? git("rev-parse", "--verify", "--end-of-options", args.before + "^{commit}") : null;
const steps = makePlan(profile, args.pages?.split(","), repeats, {before: Boolean(before)});
const pages = [...new Set(steps.flatMap(step => step.pages))];
const conds = [...new Set(steps.flatMap(step => step.conds))];
const trials = steps.reduce((sum, step) => sum + step.n * step.pages.length * step.conds.length, 0);
const out = resolve(WORK, "results", id);
const legacy = ["publication", "full"].includes(profile);
const trace = ["full", "equivalent-full"].includes(profile);
const fixtures = join(out, "fixtures");
if (args.recording && !/^[\w-]{1,90}$/.test(args.recording)) throw new Error("--recording には前の計測の ID を指定してください");
const recorded = args.recording ? resolve(WORK, "results", args.recording, "fixtures") : null;
if (recorded && !existsSync(join(recorded, "index.json"))) throw new Error("録画がありません: " + recorded);
const samplingSeconds = steps.reduce((sum, step) => sum + step.n * step.pages.length * step.conds.length
	* ((step.throttle > 1 ? 6 : 3) + (step.mode === "idle" ? (step.idleMs ?? 15000) / 1000 : 0)), 0);
const description = {
	profile, ref, before, steps, seed: Number(args.seed), out, trials, samplingSeconds,
	...(recorded && {recording: args.recording}),
	...(comparison && {suiteHash: comparison.hash}), ...(trace && {traceTrials: pages.length * conds.length})
};
console.log(JSON.stringify(description, null, 2));
if (args.plan) process.exit(0);

const locks = join(WORK, "locks");
mkdirSync(locks, {recursive: true});
const lockPath = join(locks, id + ".lock");
let lock;
try {
	lock = openSync(lockPath, "wx");
} catch (error) {
	if ((error as NodeJS.ErrnoException).code === "EEXIST") throw new Error("同じ ID の計測が実行中です: " + lockPath, {cause: error});
	throw error;
}
writeFileSync(lock, String(process.pid));
closeSync(lock);
process.on("exit", () => unlinkSync(lockPath));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => process.exit(signal === "SIGINT" ? 130 : 143));
const stateFile = join(out, "run.json");
const extension = join(WORK, "tm-ext");
const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));
if (args.resume ? !existsSync(stateFile) : existsSync(out)) {
	throw new Error(args.resume ? "再開できる計測記録がありません" : "出力先は使用済みです。別の --id を指定してください");
}
if (!existsSync(join(extension, "manifest.json"))) throw new Error("先に setup.sh を実行してください");
const require = createRequire(import.meta.url);
const playwright = require("playwright/package.json").version;
const executable = require("playwright").chromium.executablePath();
if (!existsSync(executable)) throw new Error("Chromium が見つかりません。setup.sh を確認してください");

function hashDirectory(directory: string): string {
	const hash = createHash("sha256");
	const visit = (folder: string, prefix: string): void => {
		for (const entry of readdirSync(folder, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))) {
			const path = join(folder, entry.name);
			const name = prefix + entry.name;
			if (entry.isDirectory()) visit(path, name + "/");
			else if (entry.isFile()) hash.update(name + "\0").update(createHash("sha256").update(readFileSync(path)).digest());
		}
	};
	visit(directory, "");
	return hash.digest("hex");
}

const bun = execFileSync("bun", ["--version"], {encoding: "utf8"}).trim();
const pinnedBun = (commit: string) => {
	const pin = JSON.parse(git("show", commit + ":package.json")).packageManager;
	if (pin && pin !== "bun@" + bun) throw new Error(commit + " のビルドには " + pin + " が必要です。現在: bun@" + bun);
};
pinnedBun(ref);
// regression は比較元の配布物をそのまま読む。解析用に再ビルドする場合だけ同じ Bun が必要。
if (before && trace) pinnedBun(before);
const identity = {
	...description, bun, playwright, os: process.platform + " " + release(), cpu: cpus()[0]?.model, cores: cpus().length,
	chromium: createHash("sha256").update(readFileSync(executable)).digest("hex"),
	tampermonkey: readJson(join(extension, "manifest.json")).version, extensionHash: hashDirectory(extension),
	harness: hashDirectory(join(BENCH, "harness")),
	legacy: legacy ? hashDirectory(join(WORK, "scripts")) : null,
	trace,
};
if (args.resume) {
	const prior = readJson(stateFile);
	if (JSON.stringify(prior.identity) !== JSON.stringify(identity) || prior.fixtureHash !== hashDirectory(fixtures)) {
		throw new Error("前回と現在の計測条件が一致しません。新しい ID で計測してください");
	}
} else {
	mkdirSync(out, {recursive: true});
}
const target = join(out, "toolkit");
const beforePath = join(out, "before");
const independent = join(out, "independent");
const version = JSON.parse(git("show", ref + ":userscripts/CpToolkit/meta.json")).version;
const env = {
	...process.env, BENCH_WORK: WORK, BENCH_FIXTURES: fixtures, BENCH_TOOLKIT_DIR: target,
	BENCH_BEFORE_DIR: before ? beforePath : "", BENCH_VERSION: version, BENCH_PROFILE: profile, BENCH_RUN_FILE: stateFile,
	BENCH_EQUIVALENT_DIR: comparison ? independent : "",
};
const run = (entry: string, ...params: string[]) => execFileSync(process.execPath, [join(BENCH, "harness", entry), ...params], {env, stdio: "inherit"});

function prepare(commit: string, output: string): void {
	const needsSource = legacy || comparison !== null || trace;
	const src = needsSource ? join(WORK, "src", commit) : BENCH;
	if (needsSource && !existsSync(src)) {
		mkdirSync(join(WORK, "src"), {recursive: true});
		git("worktree", "add", "--detach", src, commit);
	}
	run("prepare-toolkit.ts", src, commit, output, ...(legacy || comparison ? ["--features"] : []), ...(trace ? ["--analysis"] : []));
}

if (!args.resume) {
	prepare(ref, target);
	if (before) prepare(before, beforePath);
	if (comparison) {
		validateCoverage(comparison.suite, readJson(join(target, "features.json")));
		await stageSuite(comparison.suite, independent, pages.some(page => Object.hasOwn(OFFLINE_PAGES, page)) ? [offlineLibrary] : []);
		writeFileSync(join(independent, "suite.json"), comparison.raw);
	}
	cpSync(join(target, "source.json"), join(out, "source.json"));
	run("env.ts", out);
	// 前の録画を写すと、録画の工程は足りない応答だけを取りに行く
	if (recorded) cpSync(recorded, fixtures, {recursive: true});
	run("measure.ts", "--mode", "record", "--n", "1", "--pages", pages.join(","), "--conds", conds.join(","), "--out", join(out, "record.jsonl"));
	const provisional = stateFile + ".tmp";
	writeFileSync(provisional, JSON.stringify({
		identity, fixtureHash: hashDirectory(fixtures),
		toolkitHash: hashDirectory(target), beforeHash: before ? hashDirectory(beforePath) : null,
		...(comparison && {independentHash: hashDirectory(independent)})
	}, null, "\t"));
	renameSync(provisional, stateFile);
} else {
	const prior = readJson(stateFile);
	if (prior.toolkitHash !== hashDirectory(target) || (before && prior.beforeHash !== hashDirectory(beforePath))
		|| (comparison && prior.independentHash !== hashDirectory(independent))) {
		throw new Error("計測対象のファイルが前回と一致しません");
	}
}

function runTrace() {
	const trace = join(out, "trace.jsonl");
	if (!hasCompleteTrace(trace, identity)) {
		const pending = trace + ".tmp";
		writeFileSync(pending, "");
		run("measure.ts", "--mode", "trace", "--n", "1", "--pages", pages.join(","), "--conds", conds.join(","), "--out", pending);
		if (!hasCompleteTrace(pending, identity)) throw new Error("DOM 計測の結果がそろっていません");
		renameSync(pending, trace);
	}
}

// 詳細比較では DOM の前提を先に確認し、数時間の実測後に失敗するのを避ける。
if (profile === "equivalent-full") runTrace();
run("tm-measure.ts", "--crx", extension, "--profiles", join(out, "profiles"), "--out", join(out, "tm"), "--seed", args.seed,
	...(args.resume ? ["--resume"] : []));
if (profile === "full") runTrace();
for (const step of steps) if (!existsSync(join(out, filename(step)))) throw new Error("計測ファイルが作られませんでした: " + filename(step));
run("report.ts", out);
console.log("計測結果: " + out);
