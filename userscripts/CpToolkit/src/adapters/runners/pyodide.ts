import {runnerCatalog} from "@catalog/tables";
import type {JudgeLanguage, RunResult} from "@domain/execution/result";
import type {CodeRunner, RunnerProvider} from "@application/execution/runner-catalog";
import {createPyodideWorker, type PyodideRequest, type PyodideResponse, type PyodideWorker} from "./pyodide-worker";
import {SerialQueue} from "./serial-queue";

/** 提出のコードを打ち切るまでの時間。読み込みとパッケージの取得は含めない。 */
export const PYODIDE_TIME_LIMIT_MS = 10_000;

// 標準入力の差し替えは contextlib の非公開クラスを使わずに書く。
// sys.stdin.buffer で読む提出もあるので、バイト列の層を持つ TextIOWrapper にする。
const SETUP_CODE = `
import contextlib, io, platform, sys

@contextlib.contextmanager
def __redirect_stdin(text):
  previous = sys.stdin
  sys.stdin = io.TextIOWrapper(io.BytesIO(text.encode()), encoding="utf-8")
  try:
    yield sys.stdin
  finally:
    sys.stdin = previous

# 提出のソースは書き換えずにコンパイルし、実行ごとに新しいモジュールの名前空間で動かす。
# 関数の本体へ埋め込むと、from __future__ や複数行の文字列の中身が変わってしまう。
# __code は Python 側で初期化する。JS の null は Pyodide 0.28 から None ではなく jsnull になる
def __run(source):
  global __stdout, __stderr, __code
  __code = None
  namespace = {"__name__": "__main__", "__builtins__": __builtins__}
  with __redirect_stdin(__stdin):
    with contextlib.redirect_stdout(io.StringIO()) as __stdout:
      with contextlib.redirect_stderr(io.StringIO()) as __stderr:
        try:
          exec(compile(source, "Main.py", "exec", dont_inherit=True), namespace)
        except SystemExit as e:
          __code = e.code
`;

class PyodideRunner implements CodeRunner {
	readonly kind = "browser";
	readonly id = "browser:pyodide";
	readonly label = `${runnerCatalog.pyodide.name} [Pyodide]`;
	private worker: Promise<PyodideWorker> | null = null;
	private readonly queue = new SerialQueue();
	private readonly createWorker: () => PyodideWorker;
	private readonly timeLimitMs: number;

	constructor(createWorker: () => PyodideWorker, timeLimitMs: number) {
		this.createWorker = createWorker;
		this.timeLimitMs = timeLimitMs;
	}

	run(sourceCode: string, input: string): Promise<RunResult> {
		return this.queue.run(() => this.execute(sourceCode, input));
	}

	preload(): Promise<PyodideWorker> {
		// 読み込みに失敗したら覚えずに、次の実行で読み込み直す。一時的な通信の失敗から戻れるようにする。
		const loading = this.worker ??= this.load().catch((error: unknown) => {
			if (this.worker === loading) this.worker = null;
			throw error;
		});
		return loading;
	}

	private async load(): Promise<PyodideWorker> {
		const {baseUrl, integrity} = runnerCatalog.pyodide;
		const worker = this.createWorker();
		try {
			await this.exchange(worker, {type: "load", baseUrl, integrity, setup: SETUP_CODE});
		} catch (error) {
			worker.terminate();
			throw error;
		}
		return worker;
	}

	/** 指示を送り、読み込みの完了か実行の結果を待つ。 */
	private exchange(worker: PyodideWorker, request: PyodideRequest, onStarted?: () => void): Promise<PyodideResponse> {
		return new Promise((resolve, reject) => {
			worker.onerror = ({message}) => reject(new Error(message ?? "Pyodide worker failed"));
			worker.onmessage = ({data}) => {
				if (data.type === "started") onStarted?.();
				else if (data.type === "failed") reject(new Error(data.error));
				else resolve(data);
			};
			worker.postMessage(request);
		});
	}

	private async execute(sourceCode: string, input: string): Promise<RunResult> {
		const worker = await this.preload();
		let timer: ReturnType<typeof setTimeout> | undefined;
		let timeout!: (result: RunResult) => void;
		const timedOut = new Promise<RunResult>(resolve => void (timeout = resolve));
		const finished = this.exchange(worker, {type: "run", source: sourceCode, input}, () => {
			timer = setTimeout(() => {
				// 止まらないコードは、スレッドごと終了する。次の実行の準備を始めておく
				worker.terminate();
				this.worker = null;
				void this.preload().catch(() => undefined);
				timeout({status: "TLE", input, execTime: this.timeLimitMs});
			}, this.timeLimitMs);
		}).then((response): RunResult => {
			if (response.type !== "result") throw new Error("Invalid Pyodide response");
			const {type: _type, ...result} = response;
			return {...result, input};
		}).catch((error: unknown) => {
			worker.terminate();
			this.worker = null;
			throw error;
		});
		try {
			return await Promise.race([finished, timedOut]);
		} finally {
			clearTimeout(timer);
		}
	}
}

export class PyodideRunnerProvider implements RunnerProvider {
	private readonly runner: PyodideRunner;

	constructor(createWorker: () => PyodideWorker = createPyodideWorker, timeLimitMs = PYODIDE_TIME_LIMIT_MS) {
		this.runner = new PyodideRunner(createWorker, timeLimitMs);
	}

	async runnersFor({family}: JudgeLanguage): Promise<readonly CodeRunner[]> {
		return family === "python3" ? [this.runner] : [];
	}
}
