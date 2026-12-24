import {expect, spyOn, test} from "bun:test";
import type {CompileEntry, DispatcherRunResult} from "../types";
import type {DispatcherTransformResult} from "./dispatcherProcess";

// 利用者の設定を読まないよう、テスト用の設定ファイルを使う。
await import("../testSettings");
const {logger} = await import("../utils/logging");
const compiler = await import("./compiler");
const dispatcher = await import("./dispatcher");
const {warmUpDispatcher} = await import("./warmUp");

test("ライブラリに誤りがあっても、場所を警告して起動を続ける", async () => {
	const diagnostics = "The Java library has errors.\nlib/Bad.java:2: cannot find symbol";
	using transform = spyOn(dispatcher, "queueDispatcherTransform").mockResolvedValue({exitCode: 0, sourceCode: "class Main {}", diagnostics} as DispatcherTransformResult);
	using compile = spyOn(compiler, "getCompiledEntry").mockResolvedValue({status: "compiled"} as CompileEntry);
	using run = spyOn(dispatcher, "queueDispatcherRun").mockResolvedValue({exitCode: 0, time: 1} as DispatcherRunResult);
	using warn = spyOn(logger, "warn").mockImplementation(() => {});

	await warmUpDispatcher("library-source");
	expect(transform).toHaveBeenCalledTimes(1);
	expect(compile).toHaveBeenCalledTimes(1);
	expect(run).toHaveBeenCalled();
	expect(warn.mock.calls).toEqual([[diagnostics]]);
});
