import {execFileSync} from "node:child_process";
import {copyFileSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {join} from "node:path";

const [src, commit, out, ...flags] = process.argv.slice(2);
const userscripts = join(src, "userscripts");
const cpt = join(userscripts, "CpToolkit");
// 作業フォルダの内容にかかわらず、版情報と配布物を同じコミットから読む。
const committed = (file: string) => execFileSync("git", ["-C", src, "show", commit + ":userscripts/CpToolkit/" + file],
	{maxBuffer: 10 * 1024 * 1024});
const version = JSON.parse(committed("meta.json").toString("utf8")).version;
mkdirSync(out, {recursive: true});

const run = (cmd: string, args: string[], cwd: string) => execFileSync(cmd, args, {cwd, stdio: "inherit"});
const bundle = "CpToolkit.user.js";
if (flags.includes("--analysis")) {
	const build = readFileSync(join(userscripts, "build.ts"), "utf8");
	const minify = /(^\s*minify: false,)/m;
	const result = /^\s*return output\.text\(\);/m;
	const write = /await formatUserscriptOutput\(name, raw, banner, await loadNotices\(name\)\)/;
	const dist = /join\(root, "dist"(?=,|\))/g;
	if (!minify.test(build) || !result.test(build) || !write.test(build) || [...build.matchAll(dist)].length !== 2) {
		throw new Error("解析用ビルドの出力先を特定できません。userscripts/build.ts を確認してください");
	}
	// 元のビルドと同じディレクトリに入口だけを置き、出力先は計測ディレクトリにする。
	const scratch = mkdtempSync(join(out, "analysis-"));
	const temporary = join(userscripts, "build-bench-" + scratch.split(/[\\/]/).at(-1) + ".ts");
	try {
		// 整形前の結果を書き、同じ結果に対応するソースマップも残す。
		const map = JSON.stringify(join(scratch, bundle + ".map"));
		writeFileSync(temporary, build
			.replace(minify, '$1\n\t\tsourcemap: "external",')
			.replace(result, () => '\tfor (const item of result.outputs) if (item.kind === "sourcemap") await Bun.write(' + map + ', item);\n\treturn output.text();')
			.replace(write, "raw")
			.replace(dist, () => 'join(' + JSON.stringify(scratch)));
		run("bun", ["install", "--frozen-lockfile"], src);
		run("bun", ["run", "data:types"], userscripts);
		run("bun", [temporary, "CpToolkit"], userscripts);
		copyFileSync(join(scratch, bundle), join(out, "CpToolkit.analysis.user.js"));
		copyFileSync(join(scratch, bundle + ".map"), join(out, "CpToolkit.analysis.user.js.map"));
	} finally {
		rmSync(temporary, {force: true});
		rmSync(scratch, {recursive: true, force: true});
	}
}
writeFileSync(join(out, bundle), committed("dist/" + bundle));

if (flags.includes("--legacy") || flags.includes("--features")) {
	const registry = readFileSync(join(cpt, "src", "app", "registry.ts"), "utf8");
	const dirs = [...registry.matchAll(/from "@features\/([^/"]+)\/index"/g)].map((m) => m[1]).filter((dir) => dir !== "settings-panel");
	const features = dirs.map((dir) => {
		const index = readFileSync(join(cpt, "src", "features", dir, "index.ts"), "utf8");
		// 定義を共有の設定から展開する機能は、ID を設定の側に持つ。
		const shared = /from "@domain\/settings\/([^"]+)"/.exec(index);
		const match = /\bid: "([^"]+)"/.exec(index)
			?? (shared && /\bid: "([^"]+)"/.exec(readFileSync(join(cpt, "src", "domain", "settings", shared[1] + ".ts"), "utf8")));
		if (!match) throw new Error("機能の ID がありません: " + dir);
		return match[1];
	});
	writeFileSync(join(out, "features.json"), JSON.stringify(features, null, "\t"));
}
writeFileSync(join(out, "source.json"), JSON.stringify({version, commit}, null, "\t"));
console.log("CP Toolkit " + version + " (" + commit.slice(0, 7) + ")");
