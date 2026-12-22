import {runnerCatalog} from "@catalog/tables";
import type {JudgeLanguage} from "@domain/execution/result";
import type {CodeRunner, RunnerProvider} from "@application/execution/runner-catalog";
import {PYODIDE_WORKER_SOURCE} from "./pyodide-worker";
import {BrowserRunner, type RunnerWorker, startWorker, WORKER_TIME_LIMIT_MS, WorkerThread} from "./worker-runner";

// 標準入出力の差し替えは contextlib の非公開クラスを使わずに書く。
// 提出は sys.stdin と print のほかに、open(0)、os.read(0)、open("/dev/stdin")、sys.stdout.buffer、os.write(1) でも
// 読み書きするので、入力も出力もファイルに置いて、fd 0〜2 と /dev/stdin などにつなぐ。
const SETUP_CODE = /* language=Python format=false */ `
import contextlib, gc, os, platform, sys

for __name in ("stdin", "stdout", "stderr"):
  os.remove(f"/dev/{__name}")
  os.symlink(f"/tmp/{__name}", f"/dev/{__name}")

def __connect(path, flags, target):
  descriptor = os.open(path, flags)
  if descriptor != target:
    os.dup2(descriptor, target)
    os.close(descriptor)

@contextlib.contextmanager
def __redirect(text):
  # 前の実行の open(0) などは、回収されるときに fd を閉じる。実行の途中で閉じられないように先に回収して、つなぎ直す
  gc.collect()
  with open("/tmp/stdin", "wb") as file:
    file.write(text.encode())
  __connect("/tmp/stdin", os.O_RDONLY, 0)
  for path, target in (("/tmp/stdout", 1), ("/tmp/stderr", 2)):
    __connect(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC | os.O_APPEND, target)
  previous = sys.stdin, sys.stdout, sys.stderr
  sys.stdin = open(0, encoding="utf-8", closefd=False)
  sys.stdout = stdout = open(1, "w", encoding="utf-8", closefd=False)
  sys.stderr = stderr = open(2, "w", buffering=1, encoding="utf-8", errors="backslashreplace", closefd=False)
  try:
    yield
  finally:
    # 提出が sys.stdout を包み直すと、書き残しは包んだ側にある。閉じられていて flush できない分は飛ばす
    for stream in (sys.stdout, stdout, sys.stderr, stderr):
      with contextlib.suppress(Exception):
        stream.flush()
    sys.stdin, sys.stdout, sys.stderr = previous

def __read(path):
  with open(path, encoding="utf-8", errors="replace", newline="") as file:
    return file.read()

# 提出のソースは書き換えずにコンパイルし、実行ごとに新しいモジュールの名前空間で動かす。
# 関数の本体へ埋め込むと、from __future__ や複数行の文字列の中身が変わってしまう。
# __code は Python 側で初期化する。JS の null は Pyodide 0.28 から None ではなく jsnull になる
def __run(source):
  global __output, __error, __code
  __code = None
  namespace = {"__name__": "__main__", "__builtins__": __builtins__}
  with __redirect(__stdin):
    try:
      exec(compile(source, "Main.py", "exec", dont_inherit=True), namespace)
    except SystemExit as e:
      # python コマンドと同じく、数値でない値は標準エラーに出して、終了コードを 1 にする
      if isinstance(e.code, int):
        __code = int(e.code)
      elif e.code is not None:
        print(e.code, file=sys.stderr)
        __code = 1
  # 提出が閉じ忘れた open(1, "w") の書き残しを、読む前に出させる
  namespace.clear()
  __output, __error = __read("/tmp/stdout"), __read("/tmp/stderr")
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
