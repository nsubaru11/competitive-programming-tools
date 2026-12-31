import {afterEach, beforeEach, describe, expect, test} from "bun:test";
import type {LocalRunnerLineOffset, LocalRunnerRunResponse} from "@cp-tools/shared";
import {LocalRunnerClient} from "@application/execution/local-runner";
import type {JudgeSite} from "@application/ports/judge-site";
import {type HttpClient, RequestStoppedError} from "@application/ports/services";
import {AtCoderRunnerProvider} from "@adapters/runners/atcoder-custom-test";
import {createEndpointRunner} from "@adapters/runners/endpoint";
import {JAVASCRIPT_WORKER_SOURCE} from "@adapters/runners/javascript-worker";
import {PyodideRunnerProvider} from "@adapters/runners/pyodide";
import {ScriptRunnerProvider} from "@adapters/runners/script-runners";
import {CrossTabQueue} from "@adapters/runners/serial-queue";
import {LocalRunnerProvider, PaizaRunnerProvider} from "@adapters/runners/simple-runners";
import {WandboxRunnerProvider} from "@adapters/runners/wandbox";
import {type RunnerWorker, type WorkerRequest, type WorkerResponse, WorkerThread} from "@adapters/runners/worker-runner";
import {FakeHttpClient, MemoryStore} from "../support/fakes";
import {replaceLocks, stubLocks} from "../support/locks";

const noHttp = new FakeHttpClient(() => ({status: 500, text: ""}));

const java = {id: "1", label: "Java 21", family: "java"};

describe("PaizaRunnerProvider の確認", () => {
	const java = {id: "1", label: "Python", family: "python3"};

	test("実行中は間隔を空けて確認する", async () => {
		const times: number[] = [];
		let checks = 0;
		const http = new FakeHttpClient(({url}) => {
			if (url.includes("/create")) return {status: 200, text: '{"id": "x", "status": "running"}'};
			if (url.includes("/get_status")) {
				times.push(Date.now());
				return {status: 200, text: `{"status": "${++checks < 2 ? "running" : "completed"}"}`};
			}
			return {
				status: 200,
				text: '{"exit_code": 0, "time": "0", "memory": "0", "stdout": "1", "result": "success"}',
			};
		});
		const [runner] = await new PaizaRunnerProvider(http).runnersFor(java);
		const result = await runner?.run("print(1)", "", {});

		expect(result?.output).toBe("1");
		expect((times[1] ?? 0) - (times[0] ?? 0)).toBeGreaterThanOrEqual(900);
	});
});

describe("CrossTabQueue", () => {
	let restoreLocks: () => void;

	afterEach(() => restoreLocks());

	async function runInTwoTabs(): Promise<number> {
		let running = 0;
		let peak = 0;
		const task = async (): Promise<void> => {
			peak = Math.max(peak, ++running);
			await new Promise(resolve => setTimeout(resolve, 5));
			running--;
		};
		const tabs = [new CrossTabQueue("test"), new CrossTabQueue("test")];
		await Promise.all(tabs.flatMap(tab => [tab.run(task), tab.run(task)]));
		return peak;
	}

	test("別のタブの処理とも重ねない", async () => {
		restoreLocks = stubLocks();
		expect(await runInTwoTabs()).toBe(1);
	});

	test("Web Locks がなくてもタブの中では順番を守る", async () => {
		restoreLocks = replaceLocks(undefined);
		let running = 0;
		let peak = 0;
		const queue = new CrossTabQueue("test");
		const task = async (): Promise<void> => {
			peak = Math.max(peak, ++running);
			await new Promise(resolve => setTimeout(resolve, 1));
			running--;
		};
		await Promise.all([queue.run(task), queue.run(task)]);
		expect(peak).toBe(1);
	});
});

describe("AtCoder のコードテスト", () => {
	const finished = {Result: {ExitCode: 0, TimeConsumption: 12, MemoryConsumption: 3456}, Stdout: "ok", Stderr: ""};
	const language = {id: "6056", label: "Java24 (OpenJDK 24.0.2)", family: "java"};
	const judge = async () => ({id: "atcoder", languages: () => [language]}) as unknown as JudgeSite;
	const globals = globalThis as {unsafeWindow?: unknown};

	beforeEach(() => {
		globals.unsafeWindow = {csrfToken: "token"};
	});

	afterEach(() => {
		delete globals.unsafeWindow;
	});

	async function runner(http: FakeHttpClient) {
		const [found] = await new AtCoderRunnerProvider(http, judge).runnersFor(language);
		if (!found) throw new Error("実行環境がない");
		return found;
	}

	test("前の実行が残っていたら、終わるのを待って送り直す", async () => {
		const statuses = [{Interval: 1, Result: {ExitCode: 0, TimeConsumption: 0, MemoryConsumption: 0}}, {}, finished];
		let submits = 0;
		const http = new FakeHttpClient(({url}) => {
			if (url.endsWith("/submit/json")) return {status: 200, text: ++submits === 1 ? "busy" : ""};
			return {status: 200, text: JSON.stringify(statuses.shift())};
		});
		expect(await (await runner(http)).run("code", "input", {})).toMatchObject({
			status: "OK",
			output: "ok",
			execTime: 12,
		});
		expect(submits).toBe(2);
		expect(statuses).toHaveLength(0);
	});

	test("送り直しても断られたら、サイトの理由を伝える", async () => {
		let submits = 0;
		const http = new FakeHttpClient(({url}) => {
			if (url.endsWith("/submit/json")) {
				submits++;
				return {status: 200, text: "rejected"};
			}
			return {status: 200, text: "{}"};
		});
		await expect((await runner(http)).run("code", "input", {})).rejects.toThrow("rejected");
		expect(submits).toBe(3);
	});
});

describe("実行環境", () => {
	test("paiza の応答を実行結果に変換する", async () => {
		const http = new FakeHttpClient(({url}) => {
			if (url.includes("create")) return {status: 200, text: JSON.stringify({id: "x", status: "completed"})};
			return {
				status: 200, text: JSON.stringify({
					exit_code: 0,
					time: "0.01",
					memory: "2048",
					stdout: "ok",
					stderr: "",
					build_result: "success",
					result: "success",
				})
			};
		});
		const [runner] = await new PaizaRunnerProvider(http).runnersFor({id: "r", label: "Rust", family: "rust"});
		expect(await runner?.run("code", "input", {})).toMatchObject({
			status: "OK",
			output: "ok",
			execTime: 10,
			memory: 2.048,
		});
	});

	test("paiza のコンパイルエラーを判定する", async () => {
		const http = new FakeHttpClient(({url}) => {
			if (url.includes("create")) return {status: 200, text: JSON.stringify({id: "x", status: "completed"})};
			return {
				status: 200,
				text: JSON.stringify({
					build_result: "failure",
					build_exit_code: 1,
					build_stderr: "error",
					time: "0",
					memory: "0",
				}),
			};
		});
		const [runner] = await new PaizaRunnerProvider(http).runnersFor({id: "r", label: "Rust", family: "rust"});
		expect(await runner?.run("code", "", {})).toMatchObject({status: "CE", error: "error"});
	});

	test("Wandbox のコンパイラ一覧は言語で絞り込み、キャッシュする", async () => {
		const compilers = [
			{name: "openjdk-21", language: "Java", version: "21", switches: []},
			{name: "gcc", language: "C++", version: "13", switches: []},
		];
		const http = new FakeHttpClient(() => ({status: 200, text: JSON.stringify(compilers)}));
		const provider = new WandboxRunnerProvider(http, new MemoryStore());
		expect((await provider.runnersFor(java)).map(({id}) => id)).toEqual(["wandbox:openjdk-21"]);
		await provider.runnersFor(java);
		expect(http.requests).toHaveLength(1);
	});

	test("Wandbox へは Java の型から public を外して送り、ほかの言語はそのまま送る", async () => {
		const compilers = [
			{name: "openjdk-21", language: "Java", version: "21", switches: []},
			{name: "gcc", language: "C++", version: "13", switches: []},
		];
		const http = new FakeHttpClient(({url}) => {
			return {status: 200, text: JSON.stringify(url.endsWith("list.json") ? compilers : {status: 0})};
		});
		const provider = new WandboxRunnerProvider(http, new MemoryStore());
		const sentCode = () => (JSON.parse(http.requests.at(-1)?.body ?? "{}") as {code?: string}).code;

		const [javaRunner] = await provider.runnersFor(java);
		await javaRunner?.run("public final class Main {\n}\n", "", {});
		expect(sentCode()).toBe("final class Main {\n}\n");

		const [cppRunner] = await provider.runnersFor({id: "2", label: "C++ 23", family: "cpp"});
		await cppRunner?.run("public final class Main {\n}\n", "", {});
		expect(sentCode()).toBe("public final class Main {\n}\n");
	});

	test("Wandbox の C++ は、規格を指定できる版にだけ C++23 を指定する", async () => {
		const supported = ["gcc-13.2.0", "gcc-11.1.0", "gcc-head", "clang-17.0.1", "clang-13.0.0", "clang-head"];
		const older = ["gcc-9.3.0", "clang-12.0.0"];
		const compilers = [...supported, ...older]
			.map(name => ({name, language: "C++", version: name.split("-")[1]!, switches: []}));
		const http = new FakeHttpClient(({url}) => ({status: 200, text: JSON.stringify(url.endsWith("list.json") ? compilers : {status: 0})}));
		const runners = await new WandboxRunnerProvider(http, new MemoryStore()).runnersFor({id: "2", label: "C++ 23", family: "cpp"});
		const sentOptions = async (name: string) => {
			const runner = runners.find(({id}) => id === `wandbox:${name}`);
			expect(runner).toBeDefined();
			await runner!.run("int main() {}", "", {});
			return (JSON.parse(http.requests.at(-1)?.body ?? "{}") as {"compiler-option-raw"?: string})["compiler-option-raw"];
		};
		for (const name of supported) {
			expect(await sentOptions(name)).toBe("-std=gnu++2b\n-I.");
		}
		for (const name of older) expect(await sentOptions(name)).toBe("-I.");
	});

	test("Local Runner は同じ言語のコンパイラだけを候補にする", async () => {
		const list = [{language: "Java", compilerName: "jdk24", label: "Java 24"}, {
			language: "C++",
			compilerName: "gcc",
			label: "G++",
		}];
		const client = new LocalRunnerClient(new FakeHttpClient(() => ({
			status: 200,
			text: JSON.stringify(list),
		})), () => "http://localhost:8080");
		expect((await new LocalRunnerProvider(client).runnersFor(java)).map(({label}) => label)).toEqual(["Java 24 [localhost:8080]"]);
	});

	test("Local Runner が返した種類を、表記からの判定より優先する", async () => {
		const list = [
			{language: "My runtime", compilerName: "custom", label: "Custom", family: "java"},
			{language: "Java", compilerName: "other", label: "Other", family: "cpp"},
		];
		const client = new LocalRunnerClient(new FakeHttpClient(() => ({
			status: 200,
			text: JSON.stringify(list),
		})), () => "http://localhost:8080");
		expect((await new LocalRunnerProvider(client).runnersFor(java)).map(({id}) => id)).toEqual(["local:custom"]);
	});

	test("Local Runner の候補は、ページの表記に合う処理系を先頭にし、残りをサーバーの順に並べる", async () => {
		const list = [
			{language: "Python (CPython)", compilerName: "cpython", label: "Python (CPython)", family: "python3", match: ["CPython"]},
			{language: "Python (PyPy)", compilerName: "pypy", label: "Python (PyPy)", family: "python3", match: ["PyPy"]},
			{language: "Python (Codon)", compilerName: "codon", label: "Python (Codon)", family: "python3", match: ["Codon"]},
			{language: "C++", compilerName: "cpp", label: "C++", family: "cpp", match: []},
		];
		const client = new LocalRunnerClient(new FakeHttpClient(() => ({
			status: 200,
			text: JSON.stringify(list),
		})), () => "http://localhost:8080");
		const order = async (label: string) => {
			const runners = await new LocalRunnerProvider(client).runnersFor({id: "1", label, family: "python3"});
			return runners.map(({id, preference}) => `${id}:${preference}`);
		};
		expect(await order("Python (PyPy 3.11-v7.3.20)")).toEqual(["local:pypy:0", "local:cpython:1", "local:codon:2"]);
		expect(await order("PyPy 3-64")).toEqual(["local:pypy:0", "local:cpython:1", "local:codon:2"]);
		expect(await order("Python (Codon 0.19.3)")).toEqual(["local:codon:0", "local:cpython:1", "local:pypy:2"]);
		expect(await order("Python3")).toEqual(["local:cpython:0", "local:pypy:1", "local:codon:2"]);
	});

	test("Local Runner が match を返さなければ、順位を付けずに表記の近さへ任せる", async () => {
		const list = [{language: "Java", compilerName: "a", label: "Java 21"}, {language: "Java", compilerName: "b", label: "Java 24"}];
		const client = new LocalRunnerClient(new FakeHttpClient(() => ({
			status: 200,
			text: JSON.stringify(list),
		})), () => "http://localhost:8080");
		const runners = await new LocalRunnerProvider(client).runnersFor(java);
		expect(runners.map(({preference}) => preference)).toEqual([undefined, undefined]);
	});

	test("Local Runner がメモリの最大値を返したら、使用量として返す", async () => {
		const client = new LocalRunnerClient(new FakeHttpClient(({body}) => {
			if (body?.includes('"list"')) {
				return {status: 200, text: JSON.stringify([{language: "C++", compilerName: "cpp", label: "C++", family: "cpp"}])};
			}
			const response: LocalRunnerRunResponse = {
				status: "success", exitCode: 0, stdout: "", stderr: "", time: 1, stdoutTruncated: false, stderrTruncated: false, memory: 0, peakMemory: 3616,
			};
			return {status: 200, text: JSON.stringify(response)};
		}), () => "http://localhost:8080");
		const [runner] = await new LocalRunnerProvider(client).runnersFor({id: "1", label: "C++23 (GCC 15.2.0)", family: "cpp"});
		const result = await runner!.run("code", "", {});
		expect(result.memory).toBe(3616);
		expect(result.allocatedMemory).toBeUndefined();
	});

	test("Local Runner の計測値は累積メモリの割り当て量として返し、計測できないときは返さない", async () => {
		const runWith = async (memory: number) => {
			const client = new LocalRunnerClient(new FakeHttpClient(({body}) => {
				if (body?.includes('"list"')) {
					return {
						status: 200,
						text: JSON.stringify([{language: "Java", compilerName: "java24", label: "Java 24"}]),
					};
				}
				const response: LocalRunnerRunResponse = {
					status: "success", exitCode: 0, stdout: "", stderr: "", time: 1, stdoutTruncated: false, stderrTruncated: false, memory,
				};
				return {status: 200, text: JSON.stringify(response)};
			}), () => "http://localhost:8080");
			const [runner] = await new LocalRunnerProvider(client).runnersFor(java);
			return runner!.run("code", "", {});
		};

		const measured = await runWith(2048);
		expect(measured.allocatedMemory).toBe(2048);
		expect(measured.memory).toBeUndefined();
		expect((await runWith(0)).allocatedMemory).toBeUndefined();
	});

	test("Local Runner のコンパイルエラーは、実行の応答の stderr を CE として返す", async () => {
		const client = new LocalRunnerClient(new FakeHttpClient(({body}) => {
			if (body?.includes('"list"')) {
				return {status: 200, text: JSON.stringify([{language: "C++", compilerName: "cpp", label: "C++", family: "cpp"}])};
			}
			const failed: LocalRunnerRunResponse = {
				status: "compileError", exitCode: 1, stdout: "", stderr: "Main.cpp:4: error", time: 0, stdoutTruncated: false, stderrTruncated: false, memory: 0,
			};
			return {status: 200, text: JSON.stringify(failed)};
		}), () => "http://localhost:8080");
		const [runner] = await new LocalRunnerProvider(client).runnersFor({id: "1", label: "C++23 (GCC 15.2.0)", family: "cpp"});
		expect(await runner!.run("code", "in", {})).toEqual({status: "CE", input: "in", error: "Main.cpp:4: error"});
	});

	test("Local Runner が標準出力を切り詰めたら、先頭が合っても AC にしない", async () => {
		const runWith = async (stdoutTruncated: boolean, stderrTruncated: boolean) => {
			const client = new LocalRunnerClient(new FakeHttpClient(({body}) => {
				if (body?.includes('"list"')) {
					return {status: 200, text: JSON.stringify([{language: "C++", compilerName: "cpp", label: "C++", family: "cpp"}])};
				}
				const response: LocalRunnerRunResponse = {status: "success", exitCode: 0, stdout: "good", stderr: "", time: 1, memory: 0, stdoutTruncated, stderrTruncated};
				return {status: 200, text: JSON.stringify(response)};
			}), () => "http://localhost:8080");
			const [runner] = await new LocalRunnerProvider(client).runnersFor({id: "1", label: "C++23 (GCC 15.2.0)", family: "cpp"});
			return runner!.run("code", "", {});
		};
		expect((await runWith(true, false)).status).toBe("OLE");
		expect((await runWith(false, true)).status).toBe("OK");
	});

	test("Local Runner の変換で増えた行数を返し、0 や分からないときは返さない", async () => {
		const runWith = async (lineOffset: LocalRunnerLineOffset | undefined) => {
			const client = new LocalRunnerClient(new FakeHttpClient(({body}) => {
				if (body?.includes('"list"')) {
					return {status: 200, text: JSON.stringify([{language: "Java", compilerName: "java24", label: "Java 24"}])};
				}
				const response: LocalRunnerRunResponse = {
					status: "runtimeError", exitCode: 1, stdout: "", stderr: "at Main.main(Main.java:12)", time: 1, stdoutTruncated: false, stderrTruncated: false, memory: 0,
					...(lineOffset && {lineOffset}),
				};
				return {status: 200, text: JSON.stringify(response)};
			}), () => "http://localhost:8080");
			const [runner] = await new LocalRunnerProvider(client).runnersFor(java);
			return runner!.run("code", "", {});
		};
		expect((await runWith({header: 0, transform: 4})).lineOffset).toBe(4);
		expect((await runWith({header: 0, transform: 0})).lineOffset).toBeUndefined();
		expect((await runWith({header: 0, transform: null})).lineOffset).toBeUndefined();
		expect((await runWith(undefined)).lineOffset).toBeUndefined();
	});

	test("Local Runner のコンパイルエラーでも、変換で増えた行数を返す", async () => {
		const client = new LocalRunnerClient(new FakeHttpClient(({body}) => {
			if (body?.includes('"list"')) {
				return {status: 200, text: JSON.stringify([{language: "Java", compilerName: "java24", label: "Java 24"}])};
			}
			const failed: LocalRunnerRunResponse = {
				status: "compileError", exitCode: 1, stdout: "", stderr: "ERROR 2:13 code too large", time: 0, stdoutTruncated: false, stderrTruncated: false, memory: 0,
				lineOffset: {header: 0, transform: -1},
			};
			return {status: 200, text: JSON.stringify(failed)};
		}), () => "http://localhost:8080");
		const [runner] = await new LocalRunnerProvider(client).runnersFor(java);
		expect(await runner!.run("code", "", {})).toMatchObject({status: "CE", lineOffset: -1});
	});

	test("中止したら Local Runner との通信を切って CANCEL を返し、言語の一覧のキャッシュは残す", async () => {
		const listeners = new Set<() => void>();
		const modes: string[] = [];
		const http: HttpClient = {
			send({body, onStop}) {
				const {mode} = JSON.parse(body!) as {mode: string};
				modes.push(mode);
				if (mode === "list") {
					return Promise.resolve({status: 200, text: JSON.stringify([{language: "Java", compilerName: "java24", label: "Java 24"}])});
				}
				return new Promise((_, reject) => void onStop?.(() => reject(new RequestStoppedError())));
			},
		};
		const client = new LocalRunnerClient(http, () => "http://localhost:8080");
		const [runner] = await new LocalRunnerProvider(client).runnersFor(java);
		const pending = runner!.run("code", "in", {
			onStop: listener => {
				listeners.add(listener);
				return () => listeners.delete(listener);
			},
		});
		for (const listener of listeners) listener();
		expect(await pending).toEqual({status: "CANCEL", input: "in"});
		await client.list();
		expect(modes).toEqual(["list", "run"]);
	});

	test("Local Runner を使わない設定なら候補にしない", async () => {
		const client = new LocalRunnerClient(noHttp, () => null);
		expect(await new LocalRunnerProvider(client).runnersFor(java)).toEqual([]);
	});
});

describe("Pyodide", () => {
	const python = {id: "1", label: "Python (CPython 3.13.7)", family: "python3"};

	/** 別スレッドの Pyodide の代役。読み込みは failures 回だけ失敗する。hang なら実行の結果を返さない。 */
	function fakeWorkers(failures: number, hang = false) {
		const requests: WorkerRequest[] = [];
		let loads = 0;
		let terminated = 0;
		const create = (): RunnerWorker => {
			const worker: RunnerWorker = {
				onmessage: null,
				onerror: null,
				terminate: () => void terminated++,
				postMessage(request) {
					requests.push(request);
					const send = (data: WorkerResponse) => queueMicrotask(() => worker.onmessage?.({data}));
					if (request.type === "load") {
						send(++loads <= failures ? {type: "failed", error: "network"} : {type: "ready"});
						return;
					}
					send({type: "started"});
					if (!hang) send({type: "result", status: "OK", exitCode: "0", execTime: 1, output: "out", error: ""});
				},
			};
			return worker;
		};
		return {create, requests, loads: () => loads, terminated: () => terminated};
	}

	async function runnerFor(fake: ReturnType<typeof fakeWorkers>, timeLimitMs?: number) {
		const [runner] = await new PyodideRunnerProvider(fake.create, timeLimitMs).runnersFor(python);
		if (!runner) throw new Error("Pyodide was not offered");
		return runner;
	}

	test("提出のソースを書き換えずに別スレッドへ渡して実行する", async () => {
		const fake = fakeWorkers(0);
		const source = 'from __future__ import annotations\ns = """a\nb"""\nprint(s)\n';
		expect(await (await runnerFor(fake)).run(source, "1\n", {})).toMatchObject({status: "OK", output: "out", input: "1\n"});
		expect(fake.requests.at(-1)).toEqual({type: "run", source, input: "1\n"});
	});

	test("読み込みに失敗したら、次の実行で読み込み直す", async () => {
		const fake = fakeWorkers(1);
		const runner = await runnerFor(fake);
		await expect(runner.run("print(1)", "", {})).rejects.toThrow("network");
		expect(await runner.run("print(1)", "", {})).toMatchObject({status: "OK"});
		expect(fake.loads()).toBe(2);
	});

	test("中止したら制限時間を待たずに実行中のスレッドを終了する", async () => {
		const fake = fakeWorkers(0, true);
		const runner = await runnerFor(fake);
		await runner.preload?.();
		let stopped = false;
		const pending = runner.run("while True: pass", "", {
			cancelled: () => stopped,
			onStop(listener) {
				const timer = setTimeout(() => {
					stopped = true;
					listener();
				}, 0);
				return () => clearTimeout(timer);
			},
		});
		expect(await pending).toMatchObject({status: "CANCEL"});
		expect(fake.terminated()).toBe(1);
	});

	test("時間内に終わらないコードは、スレッドを終了して TLE にする", async () => {
		const fake = fakeWorkers(0, true);
		expect(await (await runnerFor(fake, 5)).run("while True: pass", "", {})).toMatchObject({status: "TLE", execTime: 5});
		expect(fake.terminated()).toBe(1);
	});
});

/** 別スレッドのコードを、代役の `self` で同じスレッドの上で動かす。 */
function runScript(source: string, input: string): Promise<WorkerResponse> {
	return new Promise(resolve => {
		const self = {
			setTimeout, clearTimeout,
			onmessage: null as null | ((event: {data: WorkerRequest}) => void),
			onunhandledrejection: null,
			postMessage(data: WorkerResponse) {
				if (data.type === "result") resolve(data);
			},
		};
		new Function("self", JAVASCRIPT_WORKER_SOURCE)(self);
		self.onmessage?.({data: {type: "run", source, input}});
	});
}

describe("ブラウザ内の JavaScript", () => {
	test.each([
		["fs でまとめて読む", 'const [a, b] = require("fs").readFileSync("/dev/stdin", "utf8").trim().split(" ").map(Number);\nconsole.log(a + b);', "3\n"],
		["process.stdin のイベントで読む", 'let s = "";\nprocess.stdin.on("data", c => s += c);\nprocess.stdin.on("end", () => console.log(s.trim()));', "1 2\n"],
		["readline の line で読む", 'const lines = [];\nconst rl = require("readline").createInterface({input: process.stdin});\nrl.on("line", l => lines.push(l));\nrl.on("close", () => console.log(lines.join("|")));', "1 2\n"],
		["readline の question で読む", 'const rl = require("readline").createInterface({input: process.stdin});\nconst ask = () => new Promise(r => rl.question("", r));\n(async () => { console.log(await ask()); rl.close(); })();', "1 2\n"],
		["for await で読む", 'const rl = require("node:readline").createInterface({input: process.stdin});\n(async () => { for await (const line of rl) console.log(line); })();', "1 2\n"],
		["タイマーを待つ", 'setTimeout(() => process.stdout.write("later"), 5);', "later"],
		["Node.js と同じ形で値を出力する", 'console.log([1, "a"], 10n, {x: -0}, new Set([1]));', "[ 1, 'a' ] 10n { x: -0 } Set(1) { 1 }\n"],
		["process.exit で打ち切る", 'console.log(1); process.exit(0); console.log(2);', "1\n"],
		["用意した名前を自分で宣言する", 'const process = require("process");\nconst console = require("util");\nprocess.stdout.write(console.format("%d", process.argv.length));', "2"],
	])("%s", async (_name, source, output) => {
		expect(await runScript(source, "1 2\n")).toMatchObject({status: "OK", output});
	});

	test("例外は RE にし、文法の誤りは CE にする", async () => {
		expect(await runScript('require("lodash")', "")).toMatchObject({status: "RE", exitCode: "1"});
		expect(await runScript("const = 1", "")).toMatchObject({status: "CE"});
	});

	test("JavaScript と TypeScript を同時に実行しても、どちらも結果を返す", async () => {
		let transforms = 0;
		const create = (): RunnerWorker => {
			const worker: RunnerWorker = {
				onmessage: null,
				onerror: null,
				terminate: () => undefined,
				postMessage(request) {
					if (request.type === "run" && request.input === "" && request.source === "shared") transforms++;
					const data: WorkerResponse = request.type === "load" ? {type: "ready"}
						: {type: "result", status: "OK", exitCode: "0", output: request.source, error: ""};
					setTimeout(() => worker.onmessage?.({data}), 1);
				},
			};
			return worker;
		};
		const provider = new ScriptRunnerProvider(create);
		const runners = await Promise.all(["javascript", "typescript"].map(async family =>
			(await provider.runnersFor({id: "1", label: family, family}))[0]!));
		const results = await Promise.all(runners.map((runner, index) => runner.run(`code ${index}`, "", {})));
		expect(results.map(result => result.status)).toEqual(["OK", "OK"]);
		await Promise.all(["1", "2", "3", "4"].map(input => runners[1]!.run("shared", input, {})));
		expect(transforms).toBe(1);
	});

	test("言語ごとに、対応する実行先を返す", async () => {
		const provider = new ScriptRunnerProvider();
		const labels = async (family: string) => (await provider.runnersFor({id: "1", label: family, family})).map(runner => runner.label);
		expect(await labels("javascript")).toEqual(["JavaScript [Browser]"]);
		expect(await labels("typescript")).toEqual(["TypeScript 5.9 [Browser]"]);
		expect(await labels("ruby")).toEqual(["Ruby 3.4 [ruby.wasm]"]);
		expect(await labels("cpp")).toEqual([]);
	});
});

describe("C++ のライブラリ", () => {
	const cpp = {id: "1", label: "C++23", family: "cpp"};
	const url = "https://godbolt.org";

	test("Compiler Explorer には、使う AtCoder Library のヘッダーを添えて送る", async () => {
		const http = new FakeHttpClient(({url: address, method}) => method === "POST"
			? {status: 200, text: '{"code":0,"didExecute":true,"stdout":[{"text":"ok"}]}'}
			: {status: 200, text: address.endsWith("atcoder/dsu") ? '#include "atcoder/dsu.hpp"' : "// body"});
		const runner = (await createEndpointRunner(http, {api: "godbolt", url, compiler: "g152"}, cpp))!;
		expect(runner.label).toBe("C++23 (GCC 15.2) [Compiler Explorer godbolt.org]");
		expect(await runner.run("#include <atcoder/dsu>", "", {})).toMatchObject({status: "OK"});
		const body = JSON.parse(http.requests.at(-1)!.body!);
		expect(body.files.map(({filename}: {filename: string}) => filename)).toEqual(["atcoder/dsu", "atcoder/dsu.hpp"]);
		expect(body.options.userArguments).toBe("-std=gnu++23 -O2 -I.");
		expect(body.allowStoreCodeDebug).toBe(false);
	});

	test("ライブラリを持たない実行先は、そのソースを実行できないと答える", async () => {
		const http = new FakeHttpClient(() => ({status: 200, text: "{}"}));
		const [godbolt, judge0] = await Promise.all((["godbolt", "judge0"] as const).map(async api =>
			(await createEndpointRunner(http, {api, url: api === "godbolt" ? url : "https://ce.judge0.com", compiler: api === "godbolt" ? "g152" : "105"}, cpp))!));
		const [paiza] = await new PaizaRunnerProvider(http).runnersFor(cpp);
		const supported = (source: string) => [godbolt, judge0, paiza!].map(runner => runner!.supports?.(source));
		expect(supported("#include <atcoder/all>")).toEqual([true, false, false]);
		expect(supported("#include <boost/rational.hpp>")).toEqual([false, false, false]);
		expect(supported("#include <vector>")).toEqual([true, true, true]);
		const own = (await createEndpointRunner(http, {api: "godbolt", url: "https://ce.example.org", compiler: "g152"}, cpp))!;
		expect(own.supports?.("#include <boost/rational.hpp>")).toBe(true);
	});
});

describe("URL で追加した実行先", () => {
	const url = "https://example.org";
	test("Judge0 の結果を待ち、実行時間をミリ秒に直す", async () => {
		const http = new FakeHttpClient(({method}) => method === "POST"
			? {status: 201, text: '{"token":"test"}'}
			: {status: 200, text: '{"status":{"id":3},"time":"0.012","stdout":"b2s="}'});
		const runner = (await createEndpointRunner(http, {api: "judge0", url, compiler: "62"}, java))!;
		expect(http.requests).toHaveLength(0);
		expect(await runner.run("code", "in", {})).toMatchObject({status: "OK", output: "ok", execTime: 12});
		expect(JSON.parse(http.requests[0]!.body!)).toEqual({language_id: 62, source_code: "Y29kZQ==", stdin: "aW4="});
		expect(http.requests.map(request => request.url))
			.toEqual([url + "/submissions?base64_encoded=true&wait=false", url + "/submissions/test?base64_encoded=true"]);
	});

	test("Judge0 とは日本語を base64 でやり取りし、警告があっても標準エラーを出す", async () => {
		const encode = (text: string) => Buffer.from(text).toString("base64");
		const run = async (body: object) => {
			const http = new FakeHttpClient(({method}) => method === "POST"
				? {status: 201, text: '{"token":"test"}'}
				: {status: 200, text: JSON.stringify(body)});
			const runner = (await createEndpointRunner(http, {api: "judge0", url, compiler: "62"}, java))!;
			const result = await runner.run("// 解", "入力", {});
			expect(JSON.parse(http.requests[0]!.body!)).toMatchObject({source_code: encode("// 解"), stdin: encode("入力")});
			return result;
		};
		// Judge0 の base64 は、60 文字ごとに改行が入る
		const wrapped = encode("出力".repeat(30)).replace(/.{60}/g, "$&\n");
		expect(await run({status: {id: 3}, stdout: wrapped, stderr: encode("debug"), compile_output: encode("warning")}))
			.toMatchObject({status: "OK", output: "出力".repeat(30), error: "debug"});
		expect(await run({status: {id: 6}, compile_output: encode("error: 値")})).toMatchObject({status: "CE", error: "error: 値"});
		expect(await run({status: {id: 13}, message: encode("internal")})).toMatchObject({status: "IE", error: "internal"});
	});

	test("通信の失敗と読めない応答は、サーバーの名前を付けて知らせる", async () => {
		const failure = async (api: "judge0" | "godbolt", status: number, text: string) =>
			(await createEndpointRunner(new FakeHttpClient(() => ({status, text})), {api, url, compiler: "62"}, java))!
				.run("code", "", {}).then(() => "", (error: Error) => error.message);
		expect(await failure("judge0", 429, "")).toBe("Judge0 HTTP 429");
		expect(await failure("godbolt", 500, "")).toBe("Compiler Explorer HTTP 500");
		expect(await failure("judge0", 200, "<html>")).toBe("Judge0 returned an invalid response.");
		expect(await failure("godbolt", 200, "<html>")).toBe("Compiler Explorer returned an invalid response.");
	});

	test("Compiler Explorer に実行を依頼し、標準出力を読む", async () => {
		const http = new FakeHttpClient(() => ({status: 200, text: '{"code":0,"didExecute":true,"stdout":[{"text":"ok"}]}'}));
		const runner = (await createEndpointRunner(http, {api: "godbolt", url, compiler: "g152"}, {id: "1", label: "C++", family: "cpp"}))!;
		expect(await runner.run("code", "in", {})).toMatchObject({status: "OK", output: "ok"});
		expect(http.requests[0]?.url).toBe(url + "/api/compiler/g152/compile");
		expect(JSON.parse(http.requests[0]!.body!)).toMatchObject({source: "code", options: {userArguments: "-std=gnu++23 -O2", executeParameters: {stdin: "in"}}});
	});

	test("Compiler Explorer のタイムアウトと、コンパイルの診断を読む", async () => {
		const cpp = {id: "1", label: "C++", family: "cpp"};
		const run = async (body: object) => (await createEndpointRunner(new FakeHttpClient(() => ({status: 200, text: JSON.stringify(body)})),
			{api: "godbolt", url, compiler: "g152"}, cpp))!.run("code", "", {});
		expect(await run({code: 143, didExecute: true, timedOut: true})).toMatchObject({status: "TLE"});
		expect(await run({code: -1, didExecute: false, stderr: [{text: "Build failed"}], buildResult: {stderr: [{text: "error: x"}]}}))
			.toMatchObject({status: "CE", error: "error: x"});
		// 診断の色の制御文字は除く
		expect(await run({code: -1, didExecute: false, buildResult: {stderr: [{text: "\u001b[01;31m\u001b[Kerror: \u001b[m\u001b[Kx"}]}}))
			.toMatchObject({status: "CE", error: "error: x"});
	});

	test("追加した接続先は、候補を作るときに一覧だけを取得する", async () => {
		const response: LocalRunnerRunResponse = {
			status: "success", exitCode: 0, stdout: "ok", stderr: "", time: 1, stdoutTruncated: false, stderrTruncated: false, memory: 0,
		};
		const http = new FakeHttpClient(({body}) => ({
			status: 200, text: JSON.stringify(body?.includes('"list"')
				? [{language: "Java", compilerName: "jdk", label: "Java", family: "java"}]
				: response)
		}));
		const runner = (await createEndpointRunner(http, {api: "local", url, compiler: "jdk"}, java))!;
		expect(http.requests.map(request => JSON.parse(request.body!).mode)).toEqual(["list"]);
		expect(await runner.run("code", "in", {})).toMatchObject({status: "OK", output: "ok"});
		expect(http.requests.map(request => request.url)).toEqual([url, url]);
	});
});

test("Wandbox の利用制限を実行時エラーにしない", async () => {
	const http = new FakeHttpClient(({method}) => method === "POST"
		? {status: 429, text: '{"error":"busy"}'}
		: {status: 200, text: '[{"name":"jdk","language":"Java","version":"24","switches":[]}]'});
	const [runner] = await new WandboxRunnerProvider(http, new MemoryStore()).runnersFor(java);
	await expect(runner!.run("", "", {})).rejects.toThrow("HTTP 429");
});

test("処理系の準備中でも応答が途絶えたら破棄する", async () => {
	let terminated = false;
	const thread = new WorkerThread({
		load: {type: "load"}, timeLimitMs: 10, setupLimitMs: 15,
		create: () => ({onmessage: null, onerror: null, postMessage() {}, terminate() { terminated = true; }})
	});
	await expect(thread.preload()).rejects.toThrow("timed out");
	expect(terminated).toBe(true);
});

test("Judge0 は成功と非ゼロ終了が矛盾した応答を採用しない", async () => {
	const http = new FakeHttpClient(({method}) => method === "POST"
		? {status: 201, text: '{"token":"test"}'}
		: {status: 200, text: '{"status":{"id":3},"exit_code":1,"stdout":"MQ=="}'});
	const runner = (await createEndpointRunner(http, {api: "judge0", url: "https://example.org", compiler: "62"}, java))!;
	await expect(runner.run("", "", {})).rejects.toThrow("Judge0");
});

test("Wandbox の終了シグナルを成功として扱わない", async () => {
	const http = new FakeHttpClient(({method}) => method === "POST"
		? {status: 200, text: '{"status":"0","signal":"Killed","program_output":"1"}'}
		: {status: 200, text: '[{"name":"jdk","language":"Java","version":"24","switches":[]}]'});
	const [runner] = await new WandboxRunnerProvider(http, new MemoryStore()).runnersFor(java);
	expect(await runner!.run("", "", {})).toMatchObject({status: "RE"});
});

test("Wandbox は警告のあるコードの実行時エラーを CE にせず、CE は推し量った結果として扱う", async () => {
	let response = '{"status":"101","compiler_error":"warning: unused","program_error":"panicked"}';
	const http = new FakeHttpClient(({method}) => method === "POST"
		? {status: 200, text: response}
		: {status: 200, text: '[{"name":"jdk","language":"Java","version":"24","switches":[]}]'});
	const [runner] = await new WandboxRunnerProvider(http, new MemoryStore()).runnersFor(java);
	expect(await runner!.run("", "", {})).toMatchObject({status: "RE"});
	response = '{"status":"1","compiler_error":"error: expected"}';
	expect(await runner!.run("", "", {})).toMatchObject({status: "CE"});
	expect(runner!.guessesCompileError).toBe(true);
});
