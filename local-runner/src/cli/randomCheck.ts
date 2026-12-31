/** 作った入力で2つの解答を比べ、食い違う入力を小さくして保存する。 */

import fs from "node:fs";
import path from "node:path";
import {AppError, type LocalRunnerHeaderOption} from "@cp-tools/shared";
import {generateInput} from "../generator/generate";
import {shrinkInput} from "../generator/shrink";
import {readSpec, type Spec} from "../generator/spec";
import type {SampleResult} from "../types";
import {SPEC_FILE} from "./commands/GenCommand";
import * as source from "./commands/source";
import {problemFolder} from "./localSamples";
import * as sampleJudge from "./sampleJudge";

export type RandomCheckOptions = {
	actualSourceFile: string;
	expectedSourceFile: string;
	/** gen.json か、入力を作るプログラム。省くと問題のフォルダの gen.json。 */
	gen: string | undefined;
	count: number;
	seed: number;
	shrink: boolean;
	display: sampleJudge.SampleDisplayOptions;
	lang: string | undefined;
	expectedLang: string | undefined;
	header: LocalRunnerHeaderOption;
};

/** 入力を作るもの。spec があれば、失敗した入力を小さくできる。 */
type Generator = {spec?: Spec; make: (seed: number) => Promise<string>};

async function generatorOf(file: string): Promise<Generator> {
	if (file.endsWith(".json")) {
		if (!fs.existsSync(file)) throw new AppError("input", `${file} does not exist.`, {hint: "Make it with lr gen."});
		const spec = readSpec(file);
		if (spec.unreflected.length > 0) {
			throw new AppError("input", `${file} is not ready:\n${spec.unreflected.map(reason => `  - ${reason}`).join("\n")}`, {hint: 'Fix the file and empty "unreflected".'});
		}
		return {spec, make: async seed => generateInput(spec, seed)};
	}
	const {program, restoreNames} = await source.compileSource(file, false, {header: false});
	return {
		make: async seed => {
			const result = await sampleJudge.evaluateRun(program, seed, `${seed}\n`);
			if (result.status !== "OK") throw new AppError("input", `The generator failed for seed ${seed}: ${result.status}\n${restoreNames(result.stderr)}`);
			return result.actualOutput;
		},
	};
}

/** 1つの入力の結果。actual が無ければ、参照の解答が失敗した。 */
type Outcome = {input: string; reference: SampleResult; actual?: SampleResult};

const failureOf = ({reference, actual}: Outcome) => actual === undefined ? reference : actual.status === "AC" ? undefined : actual;

const indent = (text: string) => text.replace(/\n$/, "").split("\n").slice(0, 30).map(line => `  ${line}`).join("\n");

/**
 * ランダムな入力を作り、2つの解答の出力を比べる。すべて一致すれば 0 を返す。
 * 出力の違う入力か、実行に失敗する入力が見つかったら、できるだけ小さくして fail.in に保存し、5 を返す。
 */
export async function runRandomCheck(options: RandomCheckOptions): Promise<number> {
	const folder = problemFolder(options.actualSourceFile);
	const generator = await generatorOf(options.gen ?? path.join(folder, SPEC_FILE));
	const {header} = options;
	const actual = await source.compileSource(options.actualSourceFile, false, {lang: options.lang, header});
	const expected = await source.compileSource(options.expectedSourceFile, false, {lang: options.expectedLang, header});

	const compare = async (input: string, index: number): Promise<Outcome> => {
		const reference = await sampleJudge.evaluateRun(expected.program, index, input);
		if (reference.status !== "OK") return {input, reference};
		return {input, reference, actual: await sampleJudge.evaluateRun(actual.program, index, input, reference.actualOutput)};
	};

	console.log(`[crosscheck] actual=${actual.originalFileName}  expected=${expected.originalFileName}  random=${options.count} (seed ${options.seed}..)`);
	const parallel = Math.min(actual.program.maxParallelRuns, expected.program.maxParallelRuns);
	const end = options.seed + options.count;
	for (let first = options.seed; first < end; first += parallel) {
		const seeds = Array.from({length: Math.min(parallel, end - first)}, (_, i) => first + i);
		const outcomes = await Promise.all(seeds.map(async seed => compare(await generator.make(seed), seed)));
		const at = outcomes.findIndex(outcome => failureOf(outcome) !== undefined);
		if (at >= 0) return report(outcomes[at]!, seeds[at]!);
		if (process.stdout.isTTY) process.stdout.write(`\r\x1b[2K${first - options.seed + seeds.length}/${options.count} matched`);
	}
	if (process.stdout.isTTY) process.stdout.write("\r\x1b[2K");
	console.log(`All ${options.count} inputs matched.`);
	return 0;

	async function report(found: Outcome, seed: number): Promise<number> {
		if (process.stdout.isTTY) process.stdout.write("\r\x1b[2K");
		let outcome = found;
		const status = failureOf(found)!.status;
		const referenceFailed = found.actual === undefined;
		const reason = referenceFailed ? "the expected solution failed" : status === "WA" ? "the outputs differ" : "the actual solution failed";
		console.log(`Seed ${seed}: ${reason} (${status})`);
		// 縮小が中断されても、最初に見つけた反例を残す。
		fs.mkdirSync(folder, {recursive: true});
		const save = (result: Outcome) => {
			fs.writeFileSync(path.join(folder, "fail.in"), result.input, "utf8");
			const output = path.join(folder, "fail.out");
			if (result.actual) fs.writeFileSync(output, result.reference.actualOutput, "utf8");
			else fs.rmSync(output, {force: true});
		};
		save(found);
		if (options.shrink && generator.spec) {
			await shrinkInput(generator.spec, found.input, async input => {
				const next = await compare(input, seed);
				// 同じ側が同じ理由で失敗する入力だけを採る
				const same = (next.actual === undefined) === referenceFailed && failureOf(next)?.status === status;
				if (same) outcome = next;
				return same;
			});
		}
		if (outcome !== found) save(outcome);
		console.log(`Input${outcome === found ? "" : " (made smaller)"}:\n${indent(outcome.input)}`);
		const program = outcome.actual ? actual : expected;
		sampleJudge.printSampleResult(failureOf(outcome)!, program.restoreNames, options.display);
		console.log(`Saved to ${path.join(folder, "fail.in")}`);
		return 5;
	}
}
