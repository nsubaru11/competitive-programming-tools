import {type ChildProcessWithoutNullStreams, spawn} from "node:child_process";
import readline from "node:readline";
import {AppError, type CompilerDiagnostic, type LocalRunnerTransformSummary} from "@cp-tools/shared";
import {LOG_FILE_PATH} from "../config";
import type {DispatcherRunResult} from "../types";
import {CanceledError} from "../utils/interruption";
import {logger} from "../utils/logging";

// 常駐 JVM（Dispatcher）1つの起動、停止と、1件ずつの通信。通信の形は java/src/PROTOCOL.md にある。

export type DispatcherCompileResult = {
	kind: "compile";
	exitCode: number;
	diagnostics: string;
	diagnosticItems?: CompilerDiagnostic[];
	requiresIsolation?: boolean;
	timedOut?: boolean;
};

export type DispatcherTransformResult = {
	kind: "transform";
	exitCode: number;
	sourceCode: string;
	diagnostics: string;
	inlinedClasses: string[];
	diagnosticItems: CompilerDiagnostic[];
	/** 変換で変えたことの要約（JSON）。失敗したときは無い。 */
	summary?: LocalRunnerTransformSummary;
	timedOut?: boolean;
};

type DispatcherResponse = DispatcherRunResult | DispatcherCompileResult | DispatcherTransformResult;
type DispatcherKind = DispatcherResponse["kind"];
type DispatcherResultOf<K extends DispatcherKind> = Extract<DispatcherResponse, {kind: K}>;

/** JVM が起動しなかったときに確かめるもの。 */
const STARTUP_HINT = `Check "languages.java.command" in the settings and the log: ${LOG_FILE_PATH}`;

const COMMAND_BY_KIND = {run: "RUN", compile: "COMPILE", transform: "TRANSFORM"} as const;

type DispatcherProcessOptions = {
	/** JVM を起動するコマンドを用意する。起動のたびに呼ぶ。 */
	readonly launch: () => Promise<{command: string; args: readonly string[]; cwd: string; env: NodeJS.ProcessEnv}>;
	/** 起動してから READY が届くまでの上限。 */
	readonly startupTimeoutMs: number;
	/** 起動に失敗したときの案内の先頭に足す文。 */
	readonly startupHint?: string | null;
};

type RequestOptions<K extends DispatcherKind> = {
	/** {@link encodeField} で符号化した値か、数字のフラグ。 */
	readonly fields: readonly string[];
	readonly timeoutMs: number;
	/** タイムアウトのときに返す結果。 */
	readonly timedOut: () => DispatcherResultOf<K>;
	/** 順番待ちを終え、JVM へ送る直前に呼ぶ。 */
	readonly onSend?: () => void;
	/** 中断されたら、順番待ちなら送らず、処理中なら JVM を止めて、{@link CanceledError} を投げる。 */
	readonly signal?: AbortSignal | undefined;
};

type PendingRequest = {
	readonly id: string;
	readonly kind: DispatcherKind;
	readonly resolve: (response: DispatcherResponse) => void;
	readonly reject: (error: Error) => void;
};

export function encodeField(value: string): string {
	return Buffer.from(value ?? "", "utf8").toString("base64");
}

function decodeField(value = "") {
	return Buffer.from(value, "base64").toString("utf8");
}

const isSet = (flag = "0") => Number(flag) !== 0;

function decodeJson<T>(field: string | undefined, fallback: T): T {
	const text = decodeField(field);
	return text === "" ? fallback : JSON.parse(text) as T;
}

/** 応答の行を結果にする。知らない種類や、読めない JSON なら例外を投げる。 */
function parseResponse(parts: readonly string[]): DispatcherResponse {
	switch (parts[0]) {
		case "RESULT":
			return {
				kind: "run",
				exitCode: Number(parts[2]),
				time: Number(parts[3]),
				stdout: decodeField(parts[4]),
				stderr: decodeField(parts[5]),
				stdoutTruncated: isSet(parts[6]),
				stderrTruncated: isSet(parts[7]),
				memory: Number(parts[8] || "-1"),
			};
		case "COMPILED":
			return {
				kind: "compile",
				exitCode: Number(parts[2]),
				requiresIsolation: isSet(parts[3]),
				diagnostics: decodeField(parts[4]),
				diagnosticItems: decodeJson<CompilerDiagnostic[]>(parts[5], []),
			};
		case "TRANSFORMED": {
			const summary = decodeJson<LocalRunnerTransformSummary | null>(parts[7], null);
			return {
				kind: "transform",
				exitCode: Number(parts[2]),
				sourceCode: decodeField(parts[3]),
				diagnostics: decodeField(parts[4]),
				inlinedClasses: decodeField(parts[5]).split("\n").filter(Boolean),
				diagnosticItems: decodeJson<CompilerDiagnostic[]>(parts[6], []),
				...(summary && {summary}),
			};
		}
		default:
			throw new Error(`Unknown dispatcher response: ${parts.join("\t")}`);
	}
}

/** 動いていた JVM が終わった。次のリクエストで起動し直すので、もう一度試せば動く。 */
function stopped(message: string): AppError {
	return new AppError("environment", message, {hint: "Run it again.", retryable: true});
}

/** 常駐 JVM 1つ。最初のリクエストで起動し、リクエストを1件ずつ処理する。 */
export class DispatcherProcess {
	private readonly options: DispatcherProcessOptions;
	private proc: ChildProcessWithoutNullStreams | null = null;
	private startup: Promise<void> | null = null;
	private pending: PendingRequest | null = null;
	private queue: Promise<unknown> = Promise.resolve();
	private nextRequestId = 0;

	constructor(options: DispatcherProcessOptions) {
		this.options = options;
	}

	private startupFailed(message: string): AppError {
		const {startupHint} = this.options;
		return new AppError("environment", message, {hint: startupHint ? `${startupHint} ${STARTUP_HINT}` : STARTUP_HINT});
	}

	get isRunning(): boolean {
		return this.proc !== null;
	}

	/** JVM がリクエストを受け付けられるまで待つ。止まっていれば起動する。 */
	async ensureReady(): Promise<void> {
		if (this.startup === null) {
			if (this.proc !== null) return;
			this.startup = this.start().finally(() => {
				this.startup = null;
			});
		}
		await this.startup;
	}

	/** JVM を止める。処理中のリクエストは reason で終わる。 */
	stop(reason: Error = stopped("The Java process was stopped while a request was running.")): void {
		const {proc, pending} = this;
		// 先に切り離し、止めた JVM から遅れて届く行や exit を、次の JVM のものと取り違えないようにする
		this.proc = null;
		this.pending = null;
		proc?.kill("SIGKILL");
		pending?.reject(reason);
	}

	/** リクエストを順番に1件ずつ JVM へ送り、応答を待つ。タイムアウトしたら JVM を作り直し、timedOut の結果を返す。 */
	request<K extends DispatcherKind>(kind: K, options: RequestOptions<K>): Promise<DispatcherResultOf<K>> {
		const result = this.queue.then(async () => {
			if (options.signal?.aborted) throw new CanceledError();
			await this.ensureReady();
			return this.send(kind, options);
		});
		this.queue = result.catch(() => undefined);
		return result;
	}

	private async send<K extends DispatcherKind>(kind: K, {fields, timeoutMs, timedOut, onSend, signal}: RequestOptions<K>): Promise<DispatcherResultOf<K>> {
		const {proc} = this;
		if (signal?.aborted) throw new CanceledError();
		if (proc === null) throw stopped("The Java process is not running.");
		const id = String(++this.nextRequestId);
		const {promise, resolve, reject} = Promise.withResolvers<DispatcherResponse>();
		this.pending = {id, kind, resolve, reject};
		// JVM の中の処理だけを止める方法は無いので、JVM ごと止めて作り直す
		const interrupt = (finish: () => void): void => {
			if (this.pending?.id !== id) return;
			this.pending = null;
			finish();
			this.restart();
		};
		const cancel = (): void => interrupt(() => reject(new CanceledError()));
		const timer = setTimeout(() => interrupt(() => resolve(timedOut())), timeoutMs);
		signal?.addEventListener("abort", cancel, {once: true});
		try {
			onSend?.();
			proc.stdin.write(`${[COMMAND_BY_KIND[kind], id, ...fields].join("\t")}\n`, "utf8", error => {
				if (error && this.pending?.id === id) this.stop(error);
			});
			return await promise as DispatcherResultOf<K>;
		} finally {
			clearTimeout(timer);
			signal?.removeEventListener("abort", cancel);
		}
	}

	/** 次のリクエストを起動の分だけ待たせないよう、止めたらすぐに起動しておく。失敗したら、次のリクエストが起動し直す。 */
	private restart(): void {
		this.stop();
		this.ensureReady().catch((error: unknown) => logger.error("[Java] Could not restart the Java process", error));
	}

	private async start(): Promise<void> {
		const {command, args, cwd, env} = await this.options.launch();
		const proc = spawn(command, args, {cwd, env, stdio: ["pipe", "pipe", "pipe"]});
		this.proc = proc;
		const ready = Promise.withResolvers<void>();
		let started = false;
		const fail = (error: Error): void => {
			ready.reject(error);
			// 起動に失敗した JVM を残すと、次のリクエストが準備済みとみなしてしまう
			if (this.proc === proc) this.stop(error);
		};
		proc.on("error", fail);
		proc.on("exit", (code, signal) => {
			// 自分で止めた JVM は、先に切り離してあるので、ここには来ない
			if (started && this.proc === proc) logger.error(`[Java] The Java process exited unexpectedly (code=${code}, signal=${signal}).`);
			fail(started
				? stopped(`The Java process exited during execution (code=${code}, signal=${signal}).`)
				: this.startupFailed(`The Java process exited during startup (code=${code}, signal=${signal}).`));
		});
		// 書き込みの失敗は、send が write のコールバックで受け取る
		proc.stdin.on("error", () => undefined);
		// 起動に失敗した理由（JDK が古いなど）を、窓の無い起動でも後から読めるように記録する
		proc.stderr.on("data", data => logger.debug(`[Java] ${String(data).trimEnd()}`));
		readline.createInterface({input: proc.stdout, crlfDelay: Infinity}).on("line", line => {
			if (this.proc !== proc) return;
			if (started) {
				this.receive(line);
			} else if (line === "READY") {
				started = true;
				ready.resolve();
			} else {
				fail(new Error(`Unexpected dispatcher startup response: ${line}`));
			}
		});
		const timer = setTimeout(() => fail(this.startupFailed(`The Java process did not start within ${this.options.startupTimeoutMs / 1000}s.`)), this.options.startupTimeoutMs);
		try {
			await ready.promise;
		} finally {
			clearTimeout(timer);
		}
	}

	private receive(line: string): void {
		const parts = line.split("\t");
		const [type, id] = parts;
		if (type === "PONG" || type === "RUN") return;
		const {pending} = this;
		// 応答以外の行が混ざった JVM は通信を信頼できないので、止めて以降のリクエストを巻き込まない
		if (pending === null) {
			logger.error(`[Dispatcher] Unexpected response without a pending request: ${line}`);
			this.stop();
			return;
		}
		if (id !== pending.id) {
			this.stop(new Error(`Dispatcher response ID mismatch: ${line}`));
			return;
		}
		if (type === "ERROR") {
			this.pending = null;
			pending.reject(new Error(decodeField(parts[2])));
			return;
		}
		let response: DispatcherResponse;
		try {
			response = parseResponse(parts);
			if (response.kind !== pending.kind) throw new Error(`Dispatcher returned ${response.kind} for a ${pending.kind} request.`);
		} catch (error) {
			this.stop(error instanceof Error ? error : new Error(String(error)));
			return;
		}
		this.pending = null;
		pending.resolve(response);
		// 解答のスレッドが残った JVM は、RESULT の直後に自ら終了する。次のリクエストが終了中の JVM に届かないようにする
		if (type === "RESULT" && isSet(parts[9])) this.restart();
	}
}
