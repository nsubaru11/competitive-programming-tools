import {afterEach, describe, expect, test} from "bun:test";
import {once} from "node:events";
import type {AddressInfo} from "node:net";
import {AppError, type LogRecord} from "@cp-tools/shared";
import {CanceledError} from "../utils/interruption";
import type {CommandEngine} from "./commandEngine";

await import("../testSettings");
const {setCommandEngine} = await import("./execution");
const {createRunnerServer} = await import("./server");
const {logger} = await import("../utils/logging");

type Post = (body: Record<string, unknown>, signal?: AbortSignal) => Promise<Response>;

/** 空いているポートでサーバーを動かし、終わったら閉じる。 */
async function withServer(use: (post: Post) => Promise<void>, isReady?: () => boolean): Promise<void> {
	const server = createRunnerServer(() => {}, isReady);
	const listening = once(server, "listening");
	server.listen(0, "127.0.0.1");
	await listening;
	try {
		const {port} = server.address() as AddressInfo;
		await use((body, signal) => fetch(`http://127.0.0.1:${port}`, {method: "POST", body: JSON.stringify(body), ...(signal && {signal})}));
	} finally {
		const closed = once(server, "close");
		server.close();
		await closed;
	}
}

test("準備完了までは実行を受け付けず、同じポートで起動中の状態を返す", async () => {
	let ready = false;
	await withServer(async post => {
		for (const mode of ["status", "list", "run"]) {
			const response = await post({mode});
			expect(response.status).toBe(503);
			expect(await response.json()).toMatchObject({status: "starting"});
		}
		ready = true;
		const status = await post({mode: "status"});
		expect(status.status).toBe(200);
		expect(await status.json()).toMatchObject({status: "running", pid: process.pid});
	}, () => ready);
});

test("想定外の例外は例外ごと error で、誤った要求は info で記録する", async () => {
	const records: LogRecord[] = [];
	logger.addHandler({minLevel: "debug", write: record => void records.push(record)});
	const failure = new TypeError("broken engine");
	setCommandEngine({run: () => Promise.reject(failure)} as unknown as CommandEngine);
	try {
		await withServer(async post => {
			await (await post({mode: "run", programId: `1-${"0".repeat(32)}`, stdin: ""})).text();
			await (await post({mode: "run", compilerName: "nolang", sourceCode: "x"})).text();
		});
	} finally {
		setCommandEngine(null);
	}
	expect(records.find(({level}) => level === "error")?.error).toBe(failure);
	expect(records.filter(({level}) => level === "error")).toHaveLength(1);
	expect(records.find(({error}) => error instanceof AppError)?.level).toBe("info");
	expect(records.find(({message}) => message.includes("Could not handle a run request"))?.level).toBe("error");
});

describe("実行の要求の切断", () => {
	const PROGRAM_ID = `1-${"0".repeat(32)}`;
	const outcome = {exitCode: 0, signal: null, timedOut: false, stdout: "ok\n", stderr: "", stdoutTruncated: false, stderrTruncated: false, timeMs: 1, peakMemoryKb: 1, language: "cpp", startedAt: 0};

	/** 受け取った signal を渡す、代わりの実行環境。 */
	function useEngine(run: (signal: AbortSignal | undefined) => Promise<typeof outcome>): void {
		setCommandEngine({run: (_id: string, _stdin: string, signal?: AbortSignal) => run(signal)} as unknown as CommandEngine);
	}

	afterEach(() => setCommandEngine(null));

	test("応答の前に接続が切れたら、実行を中断する", async () => {
		const started = Promise.withResolvers<void>();
		const canceled = Promise.withResolvers<void>();
		useEngine(signal => new Promise((_, reject) => {
			signal?.addEventListener("abort", () => {
				canceled.resolve();
				reject(new CanceledError());
			});
			started.resolve();
		}));
		await withServer(async post => {
			const controller = new AbortController();
			const request = post({mode: "run", programId: PROGRAM_ID}, controller.signal).then(response => response.text()).catch(() => "disconnected");
			await started.promise;
			controller.abort();
			expect(await request).toBe("disconnected");
			await canceled.promise;
			// 切断のあとも、ほかの要求に応じる
			expect((await post({mode: "status"})).status).toBe(200);
		});
	});

	test("応答を返し終えた実行は、中断したことにしない", async () => {
		let received: AbortSignal | undefined;
		useEngine(async signal => {
			received = signal;
			return outcome;
		});
		await withServer(async post => {
			const response = await post({mode: "run", programId: PROGRAM_ID});
			expect(await response.json()).toMatchObject({status: "success", stdout: "ok\n"});
		});
		expect(received?.aborted).toBe(false);
	});
});
