import {AppError, errorText} from "@cp-tools/shared";
import type {RunOptions, RunResult} from "@domain/execution/result";
import {cannotRetry} from "@application/ports/request-failure";
import type {CodeRunner} from "./runner-catalog";

/** 実行先が投げた失敗を、内部エラーの結果にする。想定していない例外は、調べられるよう型の名前も残す。 */
export function failedRun(input: string, error: unknown): RunResult {
	const text = error instanceof AppError ? errorText(error) : String(error);
	return {status: "IE", input, error: text, ...(cannotRetry(error) && {cannotRetry: true})};
}

/** 1ページの単独実行と全サンプル実行が共有する。通信中の枠は中止しても応答が届くまで保持する。 */
export class RunnerQueue {
	private readonly lanes = new Map<string, {running: number; waiting: Set<() => void>}>();

	async run(runner: CodeRunner, options: RunOptions, cancel: RunResult, execute: () => Promise<RunResult>): Promise<RunResult> {
		if (runner.kind === "local") return execute();
		const limit = runner.kind === "browser" || runner.kind === "judge" ? 1 : 2;
		const key = runner.kind === "browser" ? runner.id : runner.kind;
		const lane = this.lanes.get(key) ?? {running: 0, waiting: new Set<() => void>()};
		this.lanes.set(key, lane);
		if (lane.running >= limit) {
			const ticket = Promise.withResolvers<boolean>();
			const start = () => ticket.resolve(true);
			lane.waiting.add(start);
			const unsubscribe = options.onStop?.(() => {
				if (lane.waiting.delete(start)) ticket.resolve(false);
			});
			const acquired = await ticket.promise;
			unsubscribe?.();
			if (!acquired) return cancel;
		} else lane.running++;
		try {
			return options.cancelled?.() ? cancel : await execute();
		} finally {
			const next = lane.waiting.values().next().value;
			if (next) {
				lane.waiting.delete(next);
				next();
			} else if (--lane.running === 0) this.lanes.delete(key);
		}
	}
}

/** 中止とコンパイル結果の共有は、同じコードで開始した1組だけに適用する。 */
export class SampleBatch {
	private readonly failures = new Map<string, RunResult>();
	private readonly stopped = Promise.withResolvers<void>();
	private readonly listeners = new Set<() => void>();
	private cancelled = false;

	get isStopped(): boolean {
		return this.cancelled;
	}

	onStop(listener: () => void): () => void {
		if (this.cancelled) listener();
		else this.listeners.add(listener);
		return () => this.listeners.delete(listener);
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

	run(queue: RunnerQueue, runner: CodeRunner, code: string, input: string, options: RunOptions, shareInternalError: boolean): Promise<RunResult> {
		const cancel: RunResult = {status: "CANCEL", input};
		const work = queue.run(runner, options, cancel, async () => {
			const failure = this.failures.get(runner.id);
			if (failure) return {...failure, input};
			let result: RunResult;
			try {
				result = await runner.run(code, input, options);
			} catch (error) {
				result = failedRun(input, error);
			}
			if ((result.status === "CE" && !runner.guessesCompileError) || (result.status === "IE" && (shareInternalError || result.cannotRetry))) {
				this.failures.set(runner.id, result);
			}
			return result;
		});
		return Promise.race([work, this.stopped.promise.then(() => cancel)]);
	}
}
