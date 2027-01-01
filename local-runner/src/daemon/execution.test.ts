import {afterAll, describe, expect, test} from "bun:test";
import type {LocalRunnerTransformResponse} from "@cp-tools/shared";
import {PreparationTimeoutError} from "../utils/interruption";
import type {CommandEngine, CommandLanguage} from "./commandEngine";
import type {RunnerLanguage} from "./languages";

// 利用者の設定を読まないよう、テスト用の設定ファイルを使う。
await import("../testSettings");
const {describeSkippedLanguages, prepareSource, requireLanguage, runSource, setCommandEngine, setLanguages, transformSource, withLineOffset} = await import("./execution");

const java: RunnerLanguage = {name: "java", family: "java", displayName: "Java", label: "Java", match: [], command: null};
const command = (bundle: string[] | null): RunnerLanguage => ({...java, name: "cpp", family: "cpp", command: {bundle} as unknown as CommandLanguage});
const response = (sourceCode: string): LocalRunnerTransformResponse => ({status: "success", sourceCode, diagnostics: "", inlinedClasses: [], diagnosticItems: []});

describe("withLineOffset", () => {
	test("Java は、展開で足した import とヘッダーの行数を分けて返す", () => {
		const source = "import lib.io.*;\n\npublic class A {}\n";
		const finished = "// h\n\nimport java.io.*;\nimport java.util.*;\n// import lib.io.*;\n\npublic class Main {}\n";
		expect(withLineOffset(java, source, response(finished), 2).lineOffset).toEqual({header: 2, transform: 2});
	});

	test("ヘッダーに型の宣言があっても、変換の行数は解答の宣言で数える", () => {
		const source = "\n\npublic class A { public static void main(String[] a) { throw null; } }\n";
		const finished = "class Marker {}\n\n\n\npublic class Main { public static void main(String[] a) { throw null; } }\n";
		expect(withLineOffset(java, source, response(finished), 2).lineOffset).toEqual({header: 2, transform: 0});
	});

	test("Java の変換の前に見つかったエラーは、元のソースのままなので 0 にする", () => {
		const source = "import lib.io.*;\n\npublic class A { int x = \"\"; }\n";
		expect(withLineOffset(java, source, {...response(source), status: "compileError"}).lineOffset).toEqual({header: 0, transform: 0});
	});

	test("コマンドで動かす言語は、bundle が無ければ変換の行数は 0、あれば分からない", () => {
		expect(withLineOffset(command(null), "int main() {}\n", response("// h\n\nint main() {}\n"), 2).lineOffset).toEqual({header: 2, transform: 0});
		expect(withLineOffset(command(["bundle"]), "int main() {}\n", response("int main() {}\n")).lineOffset).toEqual({header: 0, transform: null});
	});
});

describe("コンパイルのタイムアウト", () => {
	afterAll(() => {
		setLanguages([], []);
		setCommandEngine(null);
	});

	const language = command(null);
	const compiled = {status: "success", programId: `1-${"0".repeat(32)}`, sourceCode: "int main() {}\n"} as const;

	/** 指定した回数だけタイムアウトする実行環境。 */
	function useEngine(timeouts: number) {
		let calls = 0;
		const attempt = async <T>(result: T): Promise<T> => {
			if (++calls <= timeouts) throw new PreparationTimeoutError("Compilation timed out after 300ms.");
			return result;
		};
		setLanguages([language], []);
		setCommandEngine({
			prepare: () => attempt(compiled),
			transformSource: () => attempt({ok: true, sourceCode: compiled.sourceCode}),
			has: () => true,
			run: async () => ({exitCode: 0, signal: null, timedOut: false, stdout: "ok\n", stderr: "", stdoutTruncated: false, stderrTruncated: false, timeMs: 1, peakMemoryKb: 1, language: "cpp", startedAt: 0}),
		} as unknown as CommandEngine);
		return () => calls;
	}

	test("実行にはコンパイルエラーを返し、同じソースの次の実行でやり直す", async () => {
		const calls = useEngine(1);
		const run = () => runSource(language, "int main() {} // run\n", "", true, Date.now());
		expect(await run()).toMatchObject({status: "compileError", stderr: "Compilation timed out after 300ms."});
		expect(await run()).toMatchObject({status: "success", stdout: "ok\n"});
		expect(calls()).toBe(2);
	});

	test("prepare と transform にも、診断として返す", async () => {
		useEngine(2);
		const timedOut = {status: "compileError", diagnostics: "Compilation timed out after 300ms.", inlinedClasses: [], diagnosticItems: []};
		const source = "int main() {} // prepare\n";
		expect(await prepareSource(language, source, {debug: true, validate: false, header: null})).toMatchObject({...timedOut, sourceCode: source});
		expect(await transformSource(language, source, true, true)).toMatchObject({...timedOut, sourceCode: source});
		expect(await prepareSource(language, source, {debug: true, validate: false, header: null})).toMatchObject({status: "success"});
	});
});

test("場所の設定が要る言語のエラーにだけ、直し方を添える", () => {
	setLanguages([], [{name: "cpp", reason: "languages.cpp.command is not set", needsPath: true}, {name: "c", reason: "/usr/bin/gcc was not found"}]);
	try {
		expect(() => requireLanguage("cpp")).toThrow(expect.objectContaining({
			message: 'The language "cpp" is not available: languages.cpp.command is not set.',
			hint: expect.stringMatching(/"\/usr\/bin\/g\+\+".*"languages\.cpp\.command" of .*local-runner\.settings\.json.*lr stop and lr serve/),
		}));
		expect(() => requireLanguage("c")).toThrow(expect.objectContaining({hint: undefined}));
		expect(describeSkippedLanguages()).toEqual(["cpp (languages.cpp.command is not set)", "c (/usr/bin/gcc was not found)"]);
	} finally {
		setLanguages([], []);
	}
});
