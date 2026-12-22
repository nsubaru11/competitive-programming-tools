import {CanceledError} from "./interruption";

/** 実行中の分だけ枠を消費し、解放された枠は先頭の待ち手に直接渡す。 */
export class RunSlots {
	private free: number;
	private readonly waiting: Array<() => void> = [];

	constructor(limit: number) {
		if (!Number.isInteger(limit) || limit < 1) throw new RangeError("Run limit must be a positive integer.");
		this.free = limit;
	}

	/** 枠が空くのを待って work を動かす。始める前に signal が中断されたら、動かさずに {@link CanceledError} を投げる。 */
	async run<T>(work: () => Promise<T>, signal?: AbortSignal): Promise<T> {
		await this.acquire(signal);
		try {
			if (signal?.aborted) throw new CanceledError();
			return await work();
		} finally {
			const next = this.waiting.shift();
			if (next) next();
			else this.free++;
		}
	}

	private async acquire(signal: AbortSignal | undefined): Promise<void> {
		if (this.free > 0) {
			this.free--;
			return;
		}
		const {promise, resolve, reject} = Promise.withResolvers<void>();
		const cancel = (): void => {
			const index = this.waiting.indexOf(resolve);
			// もう枠を渡されていれば、待ち行列にはいない。受け取った側が枠を返す
			if (index < 0) return;
			this.waiting.splice(index, 1);
			reject(new CanceledError());
		};
		this.waiting.push(resolve);
		if (signal?.aborted) cancel();
		signal?.addEventListener("abort", cancel, {once: true});
		try {
			await promise;
		} finally {
			signal?.removeEventListener("abort", cancel);
		}
	}
}
