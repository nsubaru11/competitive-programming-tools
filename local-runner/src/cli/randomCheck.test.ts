import {expect, spyOn, test} from "bun:test";
import fs from "node:fs";
import path from "node:path";
import {TEST_SETTINGS_FILE} from "../testSettings";
import type {SampleResult} from "../types";
import * as source from "./commands/source";
import {problemFolder} from "./localSamples";
import {runRandomCheck} from "./randomCheck";
import * as sampleJudge from "./sampleJudge";

test("縮小中に実行が中断されても最初の反例と参照出力が残る", async () => {
	const actualSourceFile = path.join(path.dirname(TEST_SETTINGS_FILE), "src", "java", "A.java");
	const folder = problemFolder(actualSourceFile);
	fs.mkdirSync(folder, {recursive: true});
	fs.writeFileSync(path.join(folder, "gen.json"), JSON.stringify({
		input: [{line: ["N"]}], variables: {N: {min: "1", max: "10"}}, rules: [], unreflected: [],
	}));
	using log = spyOn(console, "log").mockImplementation(() => {});
	using compile = spyOn(source, "compileSource").mockResolvedValue({
		program: {maxParallelRuns: 1}, originalFileName: "A.java",
	} as source.CompiledSource);
	using run = spyOn(sampleJudge, "evaluateRun")
		.mockResolvedValueOnce({status: "OK", actualOutput: "original\n"} as SampleResult)
		.mockResolvedValueOnce({status: "WA"} as SampleResult)
		.mockRejectedValue(new Error("interrupted"));

	await expect(runRandomCheck({
		actualSourceFile, expectedSourceFile: "B.java", gen: undefined, count: 1, seed: 1,
		shrink: true, display: {}, lang: undefined, expectedLang: undefined, header: false,
	})).rejects.toThrow("interrupted");
	expect(run).toHaveBeenCalledTimes(3);
	expect(fs.readFileSync(path.join(folder, "fail.in"), "utf8")).toBe(run.mock.calls[0]![2]);
	expect(fs.readFileSync(path.join(folder, "fail.out"), "utf8")).toBe("original\n");
});

test.each([
	{actual: "WA", message: "the outputs differ (WA)"},
	{actual: "RE", message: "the actual solution failed (RE)"},
])("対象の解答が $actual のときは「$message」と表示する", async ({actual, message}) => {
	const actualSourceFile = path.join(path.dirname(TEST_SETTINGS_FILE), `random-${actual}`, "src", "java", "A.java");
	const folder = problemFolder(actualSourceFile);
	fs.mkdirSync(folder, {recursive: true});
	fs.writeFileSync(path.join(folder, "gen.json"), JSON.stringify({
		input: [{line: ["N"]}], variables: {N: {min: "1", max: "10"}}, rules: [], unreflected: [],
	}));
	using log = spyOn(console, "log").mockImplementation(() => {});
	using _print = spyOn(sampleJudge, "printSampleResult").mockImplementation(() => {});
	using _compile = spyOn(source, "compileSource").mockResolvedValue({
		program: {maxParallelRuns: 1}, originalFileName: "A.java",
	} as source.CompiledSource);
	using _run = spyOn(sampleJudge, "evaluateRun")
		.mockResolvedValueOnce({status: "OK", actualOutput: "1\n"} as SampleResult)
		.mockResolvedValueOnce({status: actual} as SampleResult);

	expect(await runRandomCheck({
		actualSourceFile, expectedSourceFile: "B.java", gen: undefined, count: 1, seed: 1,
		shrink: false, display: {}, lang: undefined, expectedLang: undefined, header: false,
	})).toBe(5);
	expect(log.mock.calls.flat()).toContain(`Seed 1: ${message}`);
});
