import {RunSlots} from "../../utils/runSlots";
import * as localSamples from "../localSamples";
import {runRandomCheck} from "../randomCheck";
import {reportCases} from "../reportCases";
import * as sampleJudge from "../sampleJudge";
import {CliUsageError, Command} from "./Command";
import * as options from "./options";
import * as source from "./source";

/**
 * テスト対象（actual）と参照実装（expected）を同じ入力（.in）で実行し、標準出力を比較する。
 * expected 側の出力を「正解」扱いにして、既存の test/localtest と同じ判定・表示ロジック
 * （evaluateRun / printSampleResult）をそのまま再利用する。
 *
 * 引数順は sourceFile を先頭に置く他コマンド（test/localtest/run）に合わせ、
 * テスト対象である actualSourceFile を先頭にする。testDir の自動探索も actual 側の
 * ソース位置を基準に行う（サンプルは actual と同じ場所に置かれているのが通常のため）。
 * 一方、比較結果の表示（expected vs actual）は既存の WA 差分表示と同じ並びのまま変えない。
 */
export class CrossCheck implements Command {
	readonly name = "crosscheck";
	readonly summary = "compare two solutions on the same inputs";
	readonly usage = [
		["crosscheck [options] <actualSourceFile> <expectedSourceFile> [testDir]", "cases where expected fails are reported without comparing"],
		["crosscheck --random [options] <actualSourceFile> <expectedSourceFile>", "generate inputs until the outputs differ or a solution fails"],
	] as const;

	/** ローカルの .in を入力として与え、2つのコードの実行結果を突き合わせる。 */
	async execute(args: readonly string[]): Promise<number> {
		const display: sampleJudge.SampleDisplayOptions = {};
		let expectedLang: string | undefined;
		let random = false;
		let shrink = true;
		let gen: string | undefined;
		let count: number | undefined;
		let seed: number | undefined;
		const {positionals, lang, header} = options.parseSourceArgs(args, 3, arg => {
			const expected = options.parseLangFlag(arg, "--expected-lang");
			if (expected !== undefined) {
				expectedLang = expected;
				return true;
			}
			if (arg === "--random") return random = true;
			if (arg === "--no-shrink") {
				shrink = false;
				return true;
			}
			if (arg.startsWith("--gen=")) {
				gen = arg.slice("--gen=".length);
				if (gen === "") throw new CliUsageError("--gen needs a file name.");
				return true;
			}
			const cases = options.parseIntFlag(arg, "--count", undefined, 1);
			if (cases !== undefined) {
				count = cases;
				return true;
			}
			const first = options.parseIntFlag(arg, "--seed");
			if (first !== undefined) {
				seed = first;
				return true;
			}
			return options.parseDisplayFlag(arg, display);
		});
		const [actualSourceFile, expectedSourceFile, testDir] = positionals;
		if (!actualSourceFile || !expectedSourceFile) throw new CliUsageError("crosscheck needs two source files.");
		// --gen、--count、--seed のどれかがあれば、入力を作って比べる
		if (random || gen !== undefined || count !== undefined || seed !== undefined) {
			if (testDir !== undefined) throw new CliUsageError("testDir cannot be used with generated inputs.");
			return runRandomCheck({
				actualSourceFile, expectedSourceFile, gen, shrink, display, lang, expectedLang, header,
				count: count ?? 100, seed: seed ?? 1,
			});
		}

		const actual = await source.compileSource(actualSourceFile, false, {lang, header});
		const expected = await source.compileSource(expectedSourceFile, false, {lang: expectedLang, header});
		// テストケース（.in）はテスト対象である actual 側のソースの近傍/指定 testDir から探す。
		// .out は無視する（あっても比較対象は「もう一方の実行結果」であって .out ではない）。
		const samples = localSamples.loadLocalSamples(actual.resolvedSourcePath, testDir, false);

		console.log(`[crosscheck] actual=${actual.originalFileName}  expected=${expected.originalFileName}  cases=${samples.length}`);

		const expectedSlots = new RunSlots(expected.program.maxParallelRuns);
		const actualSlots = new RunSlots(actual.program.maxParallelRuns);
		const limit = Math.max(actual.program.maxParallelRuns, expected.program.maxParallelRuns);
		const allMatched = await reportCases(samples, limit, async files => {
			const sample = files.read(false);
			const reference = await expectedSlots.run(() => sampleJudge.evaluateRun(expected.program, sample.index, sample.input));
			if (reference.status !== "OK") return {result: reference, restoreNames: expected.restoreNames};
			const result = await actualSlots.run(() => sampleJudge.evaluateRun(actual.program, sample.index, sample.input, reference.actualOutput));
			return {result, restoreNames: actual.restoreNames};
		}, ({result, restoreNames}) => sampleJudge.printSampleResult(result, restoreNames, display));
		return allMatched ? 0 : 5;
	}
}
