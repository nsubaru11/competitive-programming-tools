import {afterAll, afterEach, describe, expect, test} from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {CanceledError} from "../utils/interruption";
import {DispatcherProcess, encodeField} from "./dispatcherProcess";

// JDK が無くても通信の扱いを確かめられるよう、同じ形で応答する小さなプログラムを JVM の代わりに使う。
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dispatcher-process-"));
const script = path.join(dir, "fake.ts");
fs.writeFileSync(script, /* language=TypeScript format=false */ `
const encode = (text: string) => Buffer.from(text).toString("base64");
const decode = (text = "") => Buffer.from(text, "base64").toString();
if (process.env.FAKE_STARTUP === "exit") process.exit(1);
if (process.env.FAKE_STARTUP === "garbage") console.log("Error: could not start");
else console.log("READY");
const send = (...fields: unknown[]) => console.log(fields.join("\\t"));
for await (const line of console) {
	const [type, id, first] = line.split("\\t");
	const behavior = decode(first);
	if (type === "RUN") send("RUN");
	if (behavior === "hang") continue;
	if (behavior === "exit") process.exit(3);
	if (behavior === "error") send("ERROR", id, encode("failed in the JVM"));
	else if (behavior === "wrong-id") send("RESULT", "other", 0, 1, "", "", 0, 0, -1, 0);
	else if (behavior === "wrong-kind") send("COMPILED", id, 0, 0, "", "");
	else if (behavior === "broken-json") send("COMPILED", id, 0, 0, "", encode("{"));
	else if (type === "RUN") send("RESULT", id, 0, 5, encode(String(process.pid)), "", 0, 0, 2048, behavior === "leftover" ? 1 : 0);
	else send("COMPILED", id, 0, 1, encode("ok"), encode("[]"));
}
`);

let current: DispatcherProcess | null = null;

function create(env: () => Record<string, string> = () => ({})) {
	return current = new DispatcherProcess({
		// Windows では、止めた直後のプロセスが作業フォルダを使っている間、フォルダを消せない。最後に消す dir は使わない
		launch: async () => ({command: process.execPath, args: [script], cwd: import.meta.dir, env: {...process.env, ...env()}}),
		startupTimeoutMs: 10_000,
		startupHint: "Java 21 was found.",
	});
}

/** 実行のリクエストを送り、応答した JVM の pid を返す。 */
async function run(jvm: DispatcherProcess, behavior = "", {timeoutMs = 10_000, signal}: {timeoutMs?: number; signal?: AbortSignal} = {}) {
	const result = await jvm.request("run", {fields: [encodeField(behavior)], timeoutMs, timedOut: () => ({kind: "run", timedOut: true}), signal});
	return result.timedOut ? "timed out" : result.stdout;
}

const compile = (jvm: DispatcherProcess, behavior = "") => jvm.request("compile", {
	fields: [encodeField(behavior)],
	timeoutMs: 10_000,
	timedOut: () => ({kind: "compile", exitCode: 1, diagnostics: "timed out"}),
});

/**
 * 失敗したリクエストの例外。expect().rejects は、その場で同期して待つ。前の応答を受け取った処理の中から呼ぶと、
 * 次の応答を読めずに止まるので、先に await で受け取る。
 */
const failure = (request: Promise<unknown>) => request.then(() => null, (error: unknown) => error);

afterEach(() => {
	current?.stop();
	current = null;
});

afterAll(() => {
	fs.rmSync(dir, {recursive: true, force: true});
});

describe("DispatcherProcess", () => {
	test("最初のリクエストで起動し、同じ JVM で順番に処理する", async () => {
		const jvm = create();
		expect(jvm.isRunning).toBe(false);
		const [first, second, compiled] = await Promise.all([run(jvm), run(jvm), compile(jvm)]);
		expect(first).toMatch(/^\d+$/);
		expect(second).toBe(first);
		expect(compiled).toEqual({kind: "compile", exitCode: 0, requiresIsolation: true, diagnostics: "ok", diagnosticItems: []});
		expect(jvm.isRunning).toBe(true);
	});

	test("タイムアウトしたら JVM を作り直し、待っていたリクエストは新しい JVM で処理する", async () => {
		const jvm = create();
		const before = await run(jvm);
		const [timedOut, after] = await Promise.all([run(jvm, "hang", {timeoutMs: 100}), run(jvm)]);
		expect(timedOut).toBe("timed out");
		expect(after).toMatch(/^\d+$/);
		expect(after).not.toBe(before);
	});

	test("処理中に中断されたら、JVM を止めて次のリクエストへ進む", async () => {
		const jvm = create();
		const before = await run(jvm);
		const controller = new AbortController();
		const hanging = run(jvm, "hang", {signal: controller.signal});
		const next = run(jvm);
		setTimeout(() => controller.abort(), 50);
		expect(await failure(hanging)).toBeInstanceOf(CanceledError);
		expect(await next).not.toBe(before);
	});

	test("順番待ちの間に中断されたら送らず、JVM は止めない", async () => {
		const jvm = create();
		const controller = new AbortController();
		const first = run(jvm);
		const waiting = run(jvm, "hang", {signal: controller.signal});
		controller.abort();
		expect(await failure(waiting)).toBeInstanceOf(CanceledError);
		expect(await run(jvm)).toBe(await first);
	});

	test("終わったリクエストをあとから中断しても、JVM は止めない", async () => {
		const jvm = create();
		const controller = new AbortController();
		const pid = await run(jvm, "", {signal: controller.signal});
		controller.abort();
		expect(await run(jvm)).toBe(pid);
	});

	test("解答のスレッドが残った JVM は、次のリクエストに使わない", async () => {
		const jvm = create();
		const pid = await run(jvm, "leftover");
		expect(await run(jvm)).not.toBe(pid);
	});

	test("JVM が返した ERROR はリクエストの失敗にし、JVM は使い続ける", async () => {
		const jvm = create();
		const pid = await run(jvm);
		expect(await failure(run(jvm, "error"))).toHaveProperty("message", expect.stringContaining("failed in the JVM"));
		expect(await run(jvm)).toBe(pid);
	});

	test.each([
		["違うリクエストへの応答", "wrong-id", "ID mismatch"],
		["違う種類の応答", "wrong-kind", "returned compile for a run request"],
		["JVM の終了", "exit", "exited during execution (code=3"],
	])("%sはリクエストの失敗にし、次のリクエストは新しい JVM で処理する", async (_name, behavior, message) => {
		const jvm = create();
		const pid = await run(jvm);
		expect(await failure(run(jvm, behavior))).toHaveProperty("message", expect.stringContaining(message));
		expect(await run(jvm)).not.toBe(pid);
	});

	test("読めない診断の応答でも、例外を漏らさず次のリクエストへ進む", async () => {
		const jvm = create();
		expect(await failure(compile(jvm, "broken-json"))).toBeInstanceOf(Error);
		expect(await compile(jvm)).toMatchObject({exitCode: 0});
	});

	test("起動に失敗した JVM を準備済みとみなさず、次のリクエストで起動し直す", async () => {
		let startup = "garbage";
		const jvm = create(() => ({FAKE_STARTUP: startup}));
		expect(await failure(run(jvm))).toHaveProperty("message", expect.stringContaining("Unexpected dispatcher startup response"));
		expect(jvm.isRunning).toBe(false);
		startup = "";
		expect(await run(jvm)).toMatch(/^\d+$/);
	});

	test("起動の途中で終わったら、確かめる設定と記録の場所を示す", async () => {
		const error = await failure(run(create(() => ({FAKE_STARTUP: "exit"}))));
		expect(error).toHaveProperty("message", expect.stringContaining("exited during startup (code=1"));
		expect(error).toHaveProperty("hint", expect.stringMatching(/^Java 21 was found\. .*languages\.java\.command/));
	});

	test("コマンドが見つからなくても、リクエストの失敗として返す", async () => {
		const jvm = current = new DispatcherProcess({
			launch: async () => ({command: path.join(dir, "missing"), args: [], cwd: dir, env: process.env}),
			startupTimeoutMs: 10_000,
		});
		expect(await failure(run(jvm))).toBeInstanceOf(Error);
		expect(jvm.isRunning).toBe(false);
	});
});
