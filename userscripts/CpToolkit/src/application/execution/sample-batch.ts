import type {RunOptions, RunResult} from "@domain/execution/result";
import type {CodeRunner} from "./runner-catalog";

/** 1回の全サンプル実行の間だけ、実行先ごとに送信数と共有できる失敗を管理する。 */
export class SampleBatch {
	private readonly lanes = new Map<string, {running: number; waiting: (() => void)[]; failure?: RunResult}>();
	private readonly stopped = Promise.withResolvers<void>();
	private readonly listeners = new Set<() => void>();
	private cancelled = false;

	onStop(listener: () => void): () => void {
		if (this.cancelled) listener();
		else this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}

	get isStopped(): boolean {
		return this.cancelled;
	}

	waitForRunner(loading: Promise<CodeRunner | undefined>): Promise<CodeRunner | undefined> {
		return Promise.race([loading, this.stopped.promise.then(() => undefined)]);
	}

	stop(): void {
		this.cancelled = true;
		for (const listener of this.listeners) listener();
		this.listeners.clear();
		this.stopped.resolve();
	}

	async run(runner: CodeRunner, code: string, input: string, options: RunOptions, shareInternalError: boolean): Promise<RunResult> {
		const lane = this.lanes.get(runner.id) ?? {running: 0, waiting: [] as (() => void)[]};
		this.lanes.set(runner.id, lane);
		const limit = runner.kind === "local" ? Infinity : runner.kind === "browser" || runner.kind === "judge" ? 1 : 2;
		const cancel: RunResult = {status: "CANCEL", input};
		if (lane.running >= limit) await Promise.race([new Promise<void>(resolve => lane.waiting.push(resolve)), this.stopped.promise]);
		else lane.running++;
		try {
			if (this.isStopped || options.cancelled?.()) return cancel;
			if (lane.failure) return {...lane.failure, input};
			const result = await Promise.race([
				runner.run(code, input, options).catch((error: unknown): RunResult => ({status: "IE", input, error: String(error)})),
				this.stopped.promise.then(() => cancel),
			]);
			if (result.status === "CE" || (shareInternalError && result.status === "IE")) lane.failure = result;
			return result;
		} finally {
			const next = lane.waiting.shift();
			if (next) next();
			else lane.running--;
		}
	}
}
