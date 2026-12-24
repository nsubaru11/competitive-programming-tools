import {describe, expect, spyOn, test} from "bun:test";
import type {LocalRunnerRunResponse} from "@cp-tools/shared";
import type {PreparedProgram} from "./commands/source";

// 利用者の設定を読まないよう、テスト用の設定ファイルを使う。
await import("../testSettings");
const runnerClient = await import("../runnerClient");
const {runAndReportSamples} = await import("./sampleJudge");

const program = {current: {id: "program"}, maxParallelRuns: 1} as PreparedProgram;

/** 決まった出力を返す解答をサンプル1件で判定し、すべて AC かどうかと、表示した行を返す。 */
async function judge(stdout: string, expectedOutput: string, allowableError?: number): Promise<{accepted: boolean; lines: string[]}> {
	using _request = spyOn(runnerClient, "requestRunner").mockResolvedValue({
		status: "success", exitCode: 0, stdout, stderr: "", time: 1, stdoutTruncated: false, stderrTruncated: false, memory: 0,
	} satisfies LocalRunnerRunResponse);
	using log = spyOn(console, "log").mockImplementation(() => {});
	const accepted = await runAndReportSamples(program, [{index: 1, input: "", expectedOutput}], text => text, {}, allowableError);
	return {accepted, lines: log.mock.calls.flatMap(([text]) => String(text).split("\n"))};
}

describe("runAndReportSamples", () => {
	test("許容誤差の指定が無ければ小数の誤差を 1e-6 まで認め、0 なら桁数も比べる", async () => {
		expect((await judge("0.5\n", "0.500\n")).accepted).toBe(true);
		expect((await judge("0.5\n", "0.500\n", 0)).accepted).toBe(false);
	});

	test("差分では、誤差の範囲の行を一致として示す", async () => {
		const {accepted, lines} = await judge("0.5\n2\n", "0.500\n1\n");
		expect(accepted).toBe(false);
		expect(lines[0]).toContain("WA");
		expect(lines[0]).toContain("NG/TOTAL=1/2");
		expect(lines).toContain("  ○ 1 | 0.500    | 0.5");
		expect(lines).toContain("  × 2 | 1        | 2");
	});
});
