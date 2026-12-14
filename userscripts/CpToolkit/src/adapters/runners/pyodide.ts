import {runnerCatalog} from "@catalog/tables";
import type {JudgeLanguage} from "@domain/execution/result";
import type {CodeRunner, RunnerProvider} from "@application/execution/runner-catalog";
import {PYODIDE_WORKER_SOURCE} from "./pyodide-worker";
import {BrowserRunner, type RunnerWorker, startWorker, WORKER_TIME_LIMIT_MS, WorkerThread} from "./worker-runner";

// 標準入力の差し替えは contextlib の非公開クラスを使わずに書く。
// 提出は sys.stdin のほかに open(0)、os.read(0)、open("/dev/stdin") でも読むので、入力はファイルに置いて、
// fd 0 と /dev/stdin につなぐ。
const SETUP_CODE = `
import contextlib, gc, io, os, platform, sys

__STDIN_PATH = "/tmp/stdin"
os.remove("/dev/stdin")
os.symlink(__STDIN_PATH, "/dev/stdin")

@contextlib.contextmanager
def __redirect_stdin(text):
  # 前の実行の open(0) は fd 0 を閉じる。実行の途中で閉じられないように先に回収して、つなぎ直す
  gc.collect()
  with open(__STDIN_PATH, "wb") as file:
    file.write(text.encode())
  descriptor = os.open(__STDIN_PATH, os.O_RDONLY)
  if descriptor != 0:
    os.dup2(descriptor, 0)
    os.close(descriptor)
  previous = sys.stdin
  sys.stdin = open(0, encoding="utf-8", closefd=False)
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
          # python コマンドと同じく、数値でない値は標準エラーに出して、終了コードを 1 にする
          if isinstance(e.code, int):
            __code = int(e.code)
          elif e.code is not None:
            print(e.code, file=sys.stderr)
            __code = 1
`;

export class PyodideRunnerProvider implements RunnerProvider {
	private readonly runner: CodeRunner;

	constructor(createWorker: () => RunnerWorker = () => startWorker(PYODIDE_WORKER_SOURCE), timeLimitMs = WORKER_TIME_LIMIT_MS) {
		const {name, baseUrl, integrity} = runnerCatalog.pyodide;
		const thread = new WorkerThread({create: createWorker, load: {type: "load", baseUrl, integrity, setup: SETUP_CODE}, timeLimitMs});
		this.runner = new BrowserRunner("browser:pyodide", `${name} [Pyodide]`,
			(source, input, options) => thread.run(source, input, options), () => thread.preload());
	}

	async runnersFor({family}: JudgeLanguage): Promise<readonly CodeRunner[]> {
		return family === "python3" ? [this.runner] : [];
	}
}
