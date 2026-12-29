import type {LocalRunnerHeaderOption} from "@cp-tools/shared";
import {requireOnline} from "../../runnerClient";
import type {Task} from "../../types";
import * as atcoder from "../atcoder";
import type {SourceLanguage} from "../language";
import {inferTask} from "../localTask";
import * as parser from "../parser";
import * as sampleCache from "../sampleCache";
import * as sampleJudge from "../sampleJudge";
import * as taskUtils from "../task";
import {CliUsageError, type Command} from "./Command";
import * as options from "./options";
import * as source from "./source";

/**
 * サンプルケースと、実行時間制限、問題文が認める誤差を取得する。キャッシュにあればそれを使い、無ければ問題ページを
 * フェッチして抽出・保存する。サンプルは不変なので test → submit の二重取得を避けられる。
 */
async function getSamplesWithCache(task: Task): Promise<sampleCache.CachedTaskData> {
	const cached = sampleCache.readCachedSamples(task);
	if (cached) return cached;
	await requireOnline("download missing samples from AtCoder");
	const taskHtml = await atcoder.httpGetText(task.taskUrl, atcoder.toCookieHeader());
	const data = {
		samples: parser.extractSamples(taskHtml),
		timeLimitMs: parser.extractTimeLimitMs(taskHtml),
		allowableError: parser.extractAllowableError(taskHtml),
	};
	sampleCache.writeCachedSamples(task, data);
	return data;
}

/** サンプル実行を終えた時点で onSamplesComplete に渡すコンテキスト。 */
export type TaskRunContext = {
	task: Task;
	language: SourceLanguage;
	transformed: string;
	allAccepted: boolean;
	force: boolean;
};

/**
 * test / submit の共通テンプレート。
 * 「ソース整形 → サンプル取得 → ローカル実行 → 結果表示」までを担い、
 * その後の振る舞い（test は終了、submit は提出）をサブクラスの onSamplesComplete に委ねる。
 */
export abstract class TaskCommand implements Command {
	abstract readonly name: string;
	abstract readonly summary: string;
	abstract readonly usage: Command["usage"];
	/** -f/--force を受け付けるか（submit のみ true）。 */
	protected abstract readonly allowForce: boolean;
	/** DEBUG 有効化の既定値（test は true、submit は本番なので false）。-d/--debug で上書き可。 */
	protected abstract readonly debug: boolean;
	/** -d/--debug=true/false を受け付けるか（test のみ true。submit は本番なので不可）。 */
	protected readonly supportsDebugOption: boolean = false;

	async execute(args: readonly string[]): Promise<number> {
		const {task, sourceFilePath, force, debug, header, display, lang} = this.validate(args);
		if (this.name === "submit") await requireOnline("submit to AtCoder");
		const {transformed, language, program, restoreNames} = await source.compileSource(sourceFilePath, debug, {header, lang});

		const {samples, timeLimitMs, allowableError} = await getSamplesWithCache(task);
		// 問題の実行時間制限が分かれば、exec 表示の警告しきい値（80%で黄、100%で赤）に使う。
		if (timeLimitMs) {
			display.timeLimitMs = timeLimitMs;
			console.log(`Time limit: ${timeLimitMs}ms`);
		}
		if (allowableError !== undefined) console.log(`Allowable error: ${allowableError.toExponential()}`);
		// 桁数まで決められた問題で、誤った解答を提出しないよう、問題文が誤差を認めるときだけ誤差を許す
		const allPassed = await sampleJudge.runAndReportSamples(program, samples, restoreNames, display, allowableError ?? 0);
		// サンプルが無いときや、期待出力の無いサンプルがあるときは、全件 AC とはみなさない。
		const allAccepted = allPassed && samples.length > 0 && samples.every(({expectedOutput}) => typeof expectedOutput === "string");

		return this.onSamplesComplete({task, language, transformed, allAccepted, force});
	}

	/** サンプル実行後の処理。終了コードを返す。 */
	protected abstract onSamplesComplete(ctx: TaskRunContext): Promise<number> | number;

	/** 引数を検証して Task・ソースパス・各オプションへ正規化する（短縮表記の展開もここで行う）。 */
	private validate(args: readonly string[]): {
		task: Task;
		sourceFilePath: string;
		force: boolean;
		debug: boolean;
		header: LocalRunnerHeaderOption;
		display: sampleJudge.SampleDisplayOptions;
		lang: string | undefined;
	} {
		let force = false;
		let debug = this.debug; // 既定値。-d/--debug があれば上書き。
		const display: sampleJudge.SampleDisplayOptions = {};
		const {positionals, lang, header} = options.parseSourceArgs(args, 2, arg => {
			if (arg === "-f" || arg === "--force") {
				// test は提出しないので force を受け付けない。
				if (!this.allowForce) {
					throw new CliUsageError(`${arg} cannot be used with ${this.name}, because it does not submit. Use it with submit.`);
				}
				force = true;
				return true;
			}
			if (this.supportsDebugOption) {
				const d = options.parseBoolFlag(arg, "--debug", "-d");
				if (d !== undefined) {
					debug = d;
					return true;
				}
			}
			return options.parseDisplayFlag(arg, display, {timeLimit: false});
		});

		let task: Task | undefined;
		let sourceFilePath: string | undefined;
		if (positionals.length === 1) {
			sourceFilePath = positionals[0];
			task = inferTask(sourceFilePath);
		} else {
			let taskScreenName: string | undefined;
			[taskScreenName, sourceFilePath] = positionals;
			if (taskScreenName) task = taskUtils.parseTask(taskScreenName);
		}
		if (!task || !sourceFilePath) {
			throw new CliUsageError();
		}
		return {task, sourceFilePath, force, debug, header, display, lang};
	}
}
