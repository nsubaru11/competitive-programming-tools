import fs from "node:fs";
import path from "node:path";
import {AppError} from "@cp-tools/shared";
import {analyze} from "../../generator/analyze";
import {problemText} from "../../generator/fetch";
import {generateInput} from "../../generator/generate";
import {parseInput} from "../../generator/input";
import type {Sample} from "../../generator/pages";
import {formatSpec, readSpec, type Spec} from "../../generator/spec";
import {type Target, targetOf} from "../../generator/target";
import {requireOnline} from "../../runnerClient";
import * as color from "../../utils/color";
import {problemFolder} from "../localSamples";
import {inferTask} from "../localTask";
import {parseTask} from "../task";
import {CliUsageError, type Command} from "./Command";

export const SPEC_FILE = "gen.json";

/** 問題の指定。URL、問題の ID（abc400_d）、省略（ソースのフォルダとファイル名から AtCoder の問題を推定する）。 */
function targetFor(problem: string | undefined, sourceFile: string): Target {
	if (problem === undefined) {
		try {
			return targetOf(inferTask(sourceFile).taskUrl)!;
		} catch (error) {
			throw new AppError("input", `Could not tell the problem of ${sourceFile}.`, {hint: "Pass its URL: lr gen <url> <sourceFile>", cause: error});
		}
	}
	if (/^https?:\/\//.test(problem)) {
		const target = targetOf(problem);
		if (!target) throw new AppError("input", `Unsupported problem URL: ${problem}`, {hint: "Supported: AtCoder, yukicoder, AOJ, Library Checker."});
		return target;
	}
	return targetOf(parseTask(problem).taskUrl)!;
}

/** 入出力例をフォルダに書く。利用者のファイルを書き換えないよう、.in か .out が1つでもあれば書かない。 */
function writeSamples(folder: string, samples: readonly Sample[]): number {
	if (samples.length === 0 || fs.readdirSync(folder).some(name => /\.(in|out)$/i.test(name))) return 0;
	samples.forEach(({input, output}, i) => {
		fs.writeFileSync(path.join(folder, `${i + 1}.in`), input, "utf8");
		if (output !== undefined) fs.writeFileSync(path.join(folder, `${i + 1}.out`), output, "utf8");
	});
	return samples.length;
}

/** 使えるかどうかと、作る入力の例を表示する。 */
function report(spec: Spec, file: string): void {
	if (spec.unreflected.length > 0) {
		console.log(color.colorizeWarning("Not ready. These conditions are not in the file:", "cli"));
		for (const reason of spec.unreflected) console.log(`  - ${reason}`);
		console.log(`Edit ${file}, then empty "unreflected". Run lr gen again to check it.`);
		return;
	}
	const input = generateInput(spec, 1);
	console.log("Ready. An input of seed 1:");
	for (const line of input.replace(/\n$/, "").split("\n").slice(0, 20)) console.log(`  ${line}`);
}

/** 手で直した gen.json を、フォルダの入力例で確かめる。 */
function checkExisting(folder: string, file: string): number {
	const spec = readSpec(file);
	console.log(`Using ${file} (use -f to make it again)`);
	for (const name of fs.readdirSync(folder).filter(entry => entry.endsWith(".in")).sort()) {
		const result = parseInput(spec, fs.readFileSync(path.join(folder, name), "utf8"));
		if ("error" in result) {
			console.log(color.colorizeWarning(`${name} does not match: ${result.error}`, "cli"));
			return 1;
		}
	}
	report(spec, file);
	return 0;
}

/** 問題文を読み、ランダムな入力の作り方（gen.json）と入出力例を、解答のフォルダの中に書き出す。 */
export class GenCommand implements Command {
	readonly name = "gen";
	readonly summary = "read the constraints of a problem to generate random inputs";
	readonly usage = [
		["gen [options] <sourceFile>", "AtCoder: the problem is taken from the folder and the file name"],
		["gen [options] <url|task> <sourceFile>", "AtCoder, yukicoder, AOJ and Library Checker"],
	] as const;

	async execute(args: readonly string[]): Promise<number> {
		let force = false;
		const positionals: string[] = [];
		for (const arg of args) {
			if (arg === "-f" || arg === "--force") force = true;
			else if (arg.startsWith("-") && arg !== "--") throw new CliUsageError(`Unknown option: ${arg}`);
			else if (arg !== "--") positionals.push(arg);
		}
		const sourceFile = positionals.at(-1);
		if (!sourceFile) throw new CliUsageError();
		if (positionals.length > 2) throw new CliUsageError(`Too many arguments: ${positionals.slice(2).join(" ")}`);
		const problem = positionals.length === 2 ? positionals[0] : undefined;

		const folder = problemFolder(sourceFile);
		const file = path.join(folder, SPEC_FILE);
		if (!force && problem === undefined && fs.existsSync(file)) return checkExisting(folder, file);
		if (!force && fs.existsSync(file)) throw new AppError("input", `${file} already exists.`, {hint: "Use -f to replace it."});

		const target = targetFor(problem, sourceFile);

		await requireOnline("download a problem for lr gen");
		console.log(`[gen] ${target.url}`);
		const content = await problemText(target);
		const spec = {...analyze(target.site, content), url: target.url};
		fs.mkdirSync(folder, {recursive: true});
		fs.writeFileSync(file, formatSpec(spec), "utf8");
		console.log(`Wrote ${file}`);
		const written = writeSamples(folder, content.samples);
		if (written > 0) console.log(`Wrote ${written === 1 ? "1 sample" : `${written} samples`} to ${folder}`);
		report(spec, file);
		return 0;
	}
}
