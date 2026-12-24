import * as shared from "@cp-tools/shared";
import {requestRunner} from "../runnerClient";
import type {SamplePair, SampleResult} from "../types";
import * as color from "../utils/color";
import * as formatter from "../utils/formatter";
import type {PreparedProgram} from "./commands/source";
import type {LocalSample} from "./localSamples";
import {type ComparedLine, compareOutputs, DEFAULT_ALLOWABLE_ERROR} from "./outputComparison";
import {reportCases} from "./reportCases";

export async function postLocalRunner(program: PreparedProgram, stdinText: string): Promise<shared.LocalRunnerRunResponse> {
	const sent = program.current;
	const run = (programId: string) => requestRunner<shared.LocalRunnerRunResponse>({mode: "run", programId, stdin: stdinText});
	const result = await run(sent.id);
	if (!shared.isStaleProgramResponse(result)) return result;
	// daemon の再起動やキャッシュの追い出しでプログラムが消えたときだけ、コンパイルし直して実行する
	return run(await program.refresh(sent));
}

/**
 * ソースコードを1回実行し、（expectedOutput を渡せば）判定まで行って {@link SampleResult} を返す。
 * 「1件実行して判定する」という最小単位で、test/localtest/submit のサンプル判定（{@link runAndReportSamples}）と
 * crosscheck の2コード比較（一方の出力をもう一方の expectedOutput として渡す）の両方がこれを共有する。
 * expectedOutput 省略時は判定せず、実行結果（ステータス・出力）だけを返す。
 */
export async function evaluateRun(
	program: PreparedProgram,
	index: number,
	input: string,
	expectedOutput?: string,
	allowableError = DEFAULT_ALLOWABLE_ERROR,
): Promise<SampleResult> {
	const runnerRaw = await postLocalRunner(program, input);
	const easyLikeRun: shared.EasyTestRunResult = {
		status: shared.toEasyTestStatus(runnerRaw.status, runnerRaw.exitCode, runnerRaw.stdoutTruncated),
		output: runnerRaw.stdout || "",
		error: runnerRaw.stderr || "",
		execTime: runnerRaw.time || 0,
	};
	// 実行が正常終了（OK）し、期待出力がある場合のみ AC/WA を行単位で判定する。
	// 標準出力を切り詰めた実行（OLE）は、先頭だけが一致しても AC にしない。
	// 実行時エラー（RE/TLE/CE 等）や期待出力なし（crosscheck の基準実行・出力ファイル無しのサンプル）は
	// 実行ステータスをそのまま採用し、出力は生のまま渡す（差分表示側で同じ規則に正規化される）。
	let status: string;
	if (easyLikeRun.status !== "OK") {
		status = easyLikeRun.status;
	} else if (expectedOutput === undefined) {
		status = "OK";
	} else {
		status = compareOutputs(expectedOutput, easyLikeRun.output, allowableError).every(({matches}) => matches) ? "AC" : "WA";
	}
	return {
		index,
		status,
		execTime: easyLikeRun.execTime || 0,
		memoryKb: Number(runnerRaw.memory || 0),
		peakMemoryKb: Number(runnerRaw.peakMemory || 0),
		runnerStatus: runnerRaw.status || "",
		exitCode: Number(runnerRaw.exitCode ?? 0),
		stdoutTruncated: runnerRaw.stdoutTruncated,
		stderrTruncated: runnerRaw.stderrTruncated,
		stderr: easyLikeRun.error || "",
		actualOutput: easyLikeRun.output,
		expectedOutput: expectedOutput ?? "",
		allowableError,
	};
}

/** test / localtest / submit の表示制御オプション。 */
export type SampleDisplayOptions = {
	/** WA 差分を行数で折りたたまず全行表示する（maxLines より優先）。 */
	full?: boolean;
	/** WA 差分のうち不一致行だけを抽出して表示する（行番号は元のまま保持）。 */
	waOnly?: boolean;
	/** WA 差分の折りたたみ行数を上書きする（--max-lines=N）。未指定なら既定値。 */
	maxLines?: number;
	/**
	 * 問題の実行時間制限（ms）。test/submit が問題ページから取得した値を渡すと、
	 * exec 表示の警告しきい値（80%超=黄 / 制限以上=赤）に使う。
	 * 未指定（localtest/crosscheck 等）は 2000ms を仮の制限とする（warn=1600ms / danger=2000ms）。
	 */
	timeLimitMs?: number;
};

/** WA 差分表示の既定の折りたたみ行数（--full でこの上限を解除 / --max-lines で変更）。 */
const WA_DIFF_DEFAULT_MAX_LINES = 20;

function formatWaDiff(lines: readonly ComparedLine[], options: SampleDisplayOptions = {}): string {
	const {full = false, waOnly = false, maxLines} = options;
	const isSupportsCliColor: boolean = color.supportsCliColor();

	// 表示対象の行。waOnly のときは不一致行のみ（行番号は元のまま保持する）。
	const rows = lines.map((line, i) => ({...line, number: i + 1})).filter(({matches}) => !waOnly || !matches);

	// --full なら全件、そうでなければ上限（--max-lines があればその値、無ければ既定）で折りたたむ。
	const shown = full ? rows : rows.slice(0, maxLines ?? WA_DIFF_DEFAULT_MAX_LINES);

	const numW = String(shown.at(-1)?.number ?? 1).length;
	const w = shown.reduce((width, {expected = ""}) => Math.min(30, Math.max(width, expected.length)), 8);
	const fit = (s: string) => (s.length > w ? s.slice(0, w - 1) + "~" : s.padEnd(w));
	const NONE = "(none)";

	const header = waOnly
		? `  expected vs actual  (mismatched lines only)`
		: `  expected vs actual  (○ = match, × = mismatch)`;
	const out: string[] = [header];
	if (shown.length === 0) {
		out.push(`  (no line differs; check whitespace and the output format)`);
	}
	for (const {expected = NONE, actual = NONE, matches, number} of shown) {
		const row = `  ${matches ? "○" : "×"} ${String(number).padStart(numW)} | ${fit(expected)} | ${actual}`;
		out.push(isSupportsCliColor ? `${matches ? color.ANSI.GREEN : color.ANSI.RED}${row}${color.ANSI.RESET}` : row);
	}
	const hidden = rows.length - shown.length;
	if (hidden > 0) out.push(`  ... +${hidden} more line(s)  (use --full to show all)`);
	return out.join("\n");
}

/** サンプル1件分の結果（ステータス・出力・差分・stderr）を表示する。crosscheck からも直接呼ばれる。 */
export function printSampleResult(
	r: SampleResult,
	restoreNames: (text: string) => string,
	display: SampleDisplayOptions,
): void {
	const details = [`exec=${formatter.formatExecTime(r.execTime, formatter.thresholdsFromTimeLimit(display.timeLimitMs))}`];
	// Java の memory は使用ピーク（RSS）ではなく実行スレッドの累積アロケーション量なので alloc と明示する。
	if (r.memoryKb > 0) details.push(`alloc=${r.memoryKb}KB`);
	// プロセスとして実行する言語は、同時に使ったメモリの最大値を mem として示す。
	if (r.peakMemoryKb > 0) details.push(`mem=${r.peakMemoryKb}KB`);
	if (r.runnerStatus && r.runnerStatus !== "success") details.push(`runner=${r.runnerStatus}`);
	if (r.exitCode !== 0) details.push(`exit=${r.exitCode}`);
	const truncated = formatter.truncatedStreams(r);
	if (truncated) details.push(`trunc=${truncated}`);
	const lines = r.status === "WA" ? compareOutputs(r.expectedOutput, r.actualOutput, r.allowableError) : [];
	if (r.status === "WA") details.push(`NG/TOTAL=${lines.filter(({matches}) => !matches).length}/${lines.length}`);
	console.log(`[${r.index}] ${color.colorizeStatus(r.status)} ${details.join(" ")}`);
	if (r.status === "OK" && r.actualOutput.trim().length > 0) {
		console.log(`  [output]`);
		console.log(r.actualOutput.replace(/\s+$/, "").split(/\r?\n/).map(line => `    ${line}`).join("\n"));
	}
	if (r.status === "WA") {
		console.log(formatWaDiff(lines, display));
	}
	if (r.status !== "AC" && r.stderr && r.stderr.trim().length > 0) {
		console.log(`  [stderr]`);
		const displayStderr = restoreNames(r.stderr.trim());
		const body = displayStderr.split(/\r?\n/).map(line => `    ${line}`).join("\n");
		console.log(color.supportsCliColor() ? `${color.ANSI.RED}${body}${color.ANSI.RESET}` : body);
	}
}

/**
 * 1回の準備結果で全ケースを実行する。ローカル入力は空き枠ができてから読む。
 * allowableError は、小数で認める誤差。問題文が分かる test と submit だけが渡す。
 */
export function runAndReportSamples(
	program: PreparedProgram,
	samples: readonly (SamplePair | LocalSample)[],
	restoreNames: (text: string) => string,
	display: SampleDisplayOptions = {},
	allowableError?: number,
): Promise<boolean> {
	return reportCases(samples, program.maxParallelRuns, async sample => {
		const {index, input, expectedOutput} = "read" in sample ? sample.read() : sample;
		return {result: await evaluateRun(program, index, input, expectedOutput, allowableError), restoreNames};
	}, ({result}) => printSampleResult(result, restoreNames, display));
}
