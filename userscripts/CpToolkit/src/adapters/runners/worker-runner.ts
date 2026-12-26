import type {RunOptions, RunResult} from "@domain/execution/result";
import type {CodeRunner} from "@application/execution/runner-catalog";
import {timeoutFailure} from "@application/ports/request-failure";
import {SerialQueue} from "./serial-queue";

/** 提出のコードを打ち切るまでの時間。読み込みとパッケージの取得は含めない。 */
export const WORKER_TIME_LIMIT_MS = 10_000;

/** 別スレッドの処理系へ送る指示。 */
export type WorkerRequest =
	| {readonly type: "load"; readonly [option: string]: string}
	| {readonly type: "run"; readonly source: string; readonly input: string};

/** 別スレッドの処理系から届く知らせ。 */
export type WorkerResponse =
	| {readonly type: "ready"}
	/** 提出のコードを動かし始めた。打ち切りの時間はここから数える。 */
	| {readonly type: "started"}
	| {readonly type: "result"; readonly status: "OK" | "RE" | "CE"; readonly exitCode: string; readonly execTime?: number; readonly output?: string; readonly error: string}
	| {readonly type: "failed"; readonly error: string};

export type RunnerWorker = {
	onmessage: ((event: {data: WorkerResponse}) => void) | null;
	onerror: ((event: {message?: string}) => void) | null;
	postMessage(message: WorkerRequest): void;
	terminate(): void;
};

/** ページと別のスレッドで動かすので、無限ループでもページは固まらず、打ち切れる。 */
export function startWorker(source: string): RunnerWorker {
	const url = URL.createObjectURL(new Blob([source], {type: "text/javascript"}));
	try {
		return new Worker(url) as unknown as RunnerWorker;
	} finally {
		URL.revokeObjectURL(url);
	}
}

export type WorkerOptions = {
	readonly create: () => RunnerWorker;
	readonly load: WorkerRequest;
	readonly timeLimitMs: number;
	readonly setupLimitMs?: number;
};

/** 読み込み済みの別スレッドを1つ持つ。指示は1つずつ送る。 */
export class WorkerThread {
	private worker: Promise<RunnerWorker> | null = null;
	private readonly options: WorkerOptions;

	constructor(options: WorkerOptions) {
		this.options = options;
	}

	preload(): Promise<RunnerWorker> {
		// 読み込みに失敗したらキャッシュせずに、次の実行で読み込み直す。一時的な通信の失敗から戻れるようにする。
		const loading = this.worker ??= this.load().catch((error: unknown) => {
			if (this.worker === loading) this.worker = null;
			throw error;
		});
		return loading;
	}

	/** いまのスレッドを終了する。次の指示では読み込み直す。 */
	discard(): void {
		void this.worker?.then(worker => worker.terminate(), () => undefined);
		this.worker = null;
	}

	async run(source: string, input: string, options?: RunOptions): Promise<RunResult> {
		if (options?.cancelled?.()) return {status: "CANCEL", input};
		const worker = await this.preload();
		if (options?.cancelled?.()) return {status: "CANCEL", input};
		const {timeLimitMs} = this.options;
		let timer: ReturnType<typeof setTimeout> | undefined;
		let timeout!: (result: RunResult) => void;
		const timedOut = new Promise<RunResult>(resolve => void (timeout = resolve));
		const finished = this.exchange(worker, {type: "run", source, input}, () => {
			timer = setTimeout(() => {
				// 止まらないコードは、スレッドごと終了する。次の実行の準備を始めておく
				this.discard();
				void this.preload().catch(() => undefined);
				timeout({status: "TLE", input, execTime: timeLimitMs});
			}, timeLimitMs);
		}, options).then((response): RunResult => {
			if (response.type !== "result") throw new Error("Invalid worker response");
			const {type: _type, ...result} = response;
			return {...result, input};
		}).catch((error: unknown): RunResult => {
			this.discard();
			if (options?.cancelled?.()) return {status: "CANCEL", input};
			throw error;
		});
		try {
			return await Promise.race([finished, timedOut]);
		} finally {
			clearTimeout(timer);
		}
	}

	private async load(): Promise<RunnerWorker> {
		const worker = this.options.create();
		try {
			await this.exchange(worker, this.options.load);
		} catch (error) {
			worker.terminate();
			throw error;
		}
		return worker;
	}

	/** 指示を送り、読み込みの完了か実行の結果を待つ。 */
	private exchange(worker: RunnerWorker, request: WorkerRequest, onStarted?: () => void, options?: RunOptions): Promise<WorkerResponse> {
		let timer: ReturnType<typeof setTimeout>;
		let unsubscribe: (() => void) | undefined;
		return new Promise<WorkerResponse>((resolve, reject) => {
			unsubscribe = options?.onStop?.(() => reject(new Error("Cancelled")));
			timer = setTimeout(() => reject(timeoutFailure("Worker setup timed out")), this.options.setupLimitMs ?? 30_000);
			let started = false;
			worker.onerror = ({message}) => reject(new Error(message ?? "Worker failed"));
			worker.onmessage = ({data}) => {
				if (data.type === "started") {
					if (!started && onStarted) {
						started = true;
						clearTimeout(timer);
						onStarted();
					}
				} else if (data.type === "failed") reject(new Error(data.error));
				else resolve(data);
			};
			worker.postMessage(request);
		}).finally(() => {
			clearTimeout(timer);
			unsubscribe?.();
			worker.onmessage = worker.onerror = null;
		});
	}
}

/** ブラウザ内で実行する環境。同じ環境の実行は順番に処理する。 */
export class BrowserRunner implements CodeRunner {
	readonly kind = "browser";
	readonly id: string;
	readonly label: string;
	private readonly queue = new SerialQueue();
	private readonly execute: (source: string, input: string, options?: RunOptions) => Promise<RunResult>;
	private readonly prepareThread: () => Promise<unknown>;

	constructor(id: string, label: string, execute: (source: string, input: string, options?: RunOptions) => Promise<RunResult>, preload: () => Promise<unknown>) {
		this.id = id;
		this.label = label;
		this.execute = execute;
		this.prepareThread = preload;
	}

	run(sourceCode: string, input: string, options: RunOptions = {}): Promise<RunResult> {
		return this.queue.run(() => this.execute(sourceCode, input, options));
	}

	preload(): Promise<unknown> {
		return this.prepareThread();
	}
}
