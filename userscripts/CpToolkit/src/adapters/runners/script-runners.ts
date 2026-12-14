import {runnerCatalog} from "@catalog/tables";
import type {JudgeLanguage, RunResult} from "@domain/execution/result";
import type {CodeRunner, RunnerProvider} from "@application/execution/runner-catalog";
import {JAVASCRIPT_WORKER_SOURCE} from "./javascript-worker";
import {RUBY_WORKER_SOURCE} from "./ruby-worker";
import {SerialQueue} from "./serial-queue";
import {TYPESCRIPT_WORKER_SOURCE} from "./typescript-worker";
import {BrowserRunner, type RunnerWorker, startWorker, WORKER_TIME_LIMIT_MS, type WorkerRequest, WorkerThread} from "./worker-runner";

/** JavaScript、TypeScript、Ruby をブラウザ内で実行する環境。 */
export class ScriptRunnerProvider implements RunnerProvider {
	private readonly runners: ReadonlyMap<string, CodeRunner>;

	constructor(create: (source: string) => RunnerWorker = startWorker, timeLimitMs = WORKER_TIME_LIMIT_MS) {
		const thread = (source: string, load: WorkerRequest) =>
			new WorkerThread({create: () => create(source), load, timeLimitMs});
		const {javascript, typescript, ruby} = runnerCatalog.browser;

		// 前の実行で書き換えた組み込みの値が残らないように、JavaScript は実行ごとに新しいスレッドで動かす
		const script = thread(JAVASCRIPT_WORKER_SOURCE, {type: "load"});
		// TypeScript も同じスレッドで動かすので、JavaScript の実行と順番に処理する
		const scripts = new SerialQueue();
		const runScript = (source: string, input: string): Promise<RunResult> => scripts.run(async () => {
			try {
				return await script.run(source, input);
			} finally {
				script.discard();
				void script.preload().catch(() => undefined);
			}
		});
		const compiler = thread(TYPESCRIPT_WORKER_SOURCE, {type: "load", url: typescript.url, integrity: typescript.integrity});
		const interpreter = thread(RUBY_WORKER_SOURCE, {
			type: "load",
			scriptUrl: ruby.scriptUrl, scriptIntegrity: ruby.scriptIntegrity,
			wasmUrl: ruby.wasmUrl, wasmIntegrity: ruby.wasmIntegrity,
		});

		this.runners = new Map([
			["javascript", new BrowserRunner("browser:javascript", `${javascript.name} [${javascript.engine}]`,
				runScript, () => script.preload())],
			["typescript", new BrowserRunner("browser:typescript", `${typescript.name} [${typescript.engine}]`,
				async (source, input) => {
					const compiled = await compiler.run(source, "");
					return compiled.status === "OK" ? runScript(compiled.output ?? "", input) : {...compiled, input};
				},
				() => compiler.preload())],
			["ruby", new BrowserRunner("browser:ruby", `${ruby.name} [${ruby.engine}]`,
				(source, input) => interpreter.run(source, input), () => interpreter.preload())],
		]);
	}

	async runnersFor({family}: JudgeLanguage): Promise<readonly CodeRunner[]> {
		const runner = family ? this.runners.get(family) : undefined;
		return runner ? [runner] : [];
	}
}
