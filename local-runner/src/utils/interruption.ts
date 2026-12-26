// 結果を出す前に終わった処理を表す例外。例外で終わった準備はキャッシュしないので、次に頼まれたときにやり直す。

/** 途中で止めた。新しいソースのコンパイルに切り替えたときと、実行を頼んだ側が接続を切ったときに起きる。 */
export class CanceledError extends Error {
	constructor() {
		super("Canceled.");
	}
}

/**
 * 変換かコンパイルが制限時間を過ぎた。message は利用者に見せる診断。
 * 同じソースでも、混んでいなければ次は間に合うことがあるので、キャッシュしてよいコンパイルエラーとは分ける。
 */
export class PreparationTimeoutError extends Error {
}

/** work を待つ。先に signal が中断されたら、待つのをやめて {@link CanceledError} を投げる。work そのものは止めない。 */
export async function untilAborted<T>(work: Promise<T>, signal: AbortSignal | undefined): Promise<T> {
	if (signal === undefined) return work;
	const {promise: aborted, reject} = Promise.withResolvers<never>();
	const cancel = (): void => reject(new CanceledError());
	if (signal.aborted) cancel();
	signal.addEventListener("abort", cancel, {once: true});
	try {
		return await Promise.race([work, aborted]);
	} finally {
		signal.removeEventListener("abort", cancel);
	}
}
