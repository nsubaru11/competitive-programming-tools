// 結果を出す前に終わった処理を表す例外。例外で終わった準備は覚えないので、次に頼まれたときにやり直す。

/** 途中で止めた。新しいソースのコンパイルに切り替えたときに起きる。 */
export class CanceledError extends Error {
	constructor() {
		super("Canceled.");
	}
}

/**
 * 変換かコンパイルが制限時間を過ぎた。message は利用者に見せる診断。
 * 同じソースでも、混んでいなければ次は間に合うことがあるので、覚えてよいコンパイルエラーとは分ける。
 */
export class PreparationTimeoutError extends Error {
}
