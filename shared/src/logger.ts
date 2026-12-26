/** 記録の重大度。大きいほど重い。 */
const SEVERITY = {debug: 10, info: 20, warn: 30, error: 40, fatal: 50} as const;

/**
 * - `debug`：原因を調べるときだけ読むもの（キャッシュの利用、準備の途中経過、無視した失敗の理由）
 * - `info`：起動と終了、リクエストごとの結果。利用者の解答の誤りもここに入れる
 * - `warn`：動き続けるが、機能が減るか精度が落ちるもの
 * - `error`：想定外の例外。そのリクエストは失敗するが、動き続ける
 * - `fatal`：起動できないか、動き続けられないもの
 */
export type LogLevel = keyof typeof SEVERITY;

export type LogRecord = {
	readonly level: LogLevel;
	readonly time: Date;
	readonly message: string;
	/** 記録のもとになった例外。無ければ undefined。 */
	readonly error?: unknown;
};

/** 記録の出力先。{@link Logger} が minLevel 以上の記録だけを渡す。 */
export interface LogHandler {
	readonly minLevel: LogLevel;

	write(record: LogRecord): void;
}

export function isLevelAtLeast(level: LogLevel, minLevel: LogLevel): boolean {
	return SEVERITY[level] >= SEVERITY[minLevel];
}

/**
 * 記録を、重大度に合った出力先へ渡す。ブラウザでも使うので、出力先（ファイル、標準エラー出力、console）は使う側が用意する。
 * 利用者への表示（コマンドの結果、エラーの案内、通知）には使わない。重大度の設定で消えてはいけないため。
 */
export class Logger {
	private readonly handlers: LogHandler[];

	constructor(handlers: readonly LogHandler[] = []) {
		this.handlers = [...handlers];
	}

	addHandler(handler: LogHandler): void {
		this.handlers.push(handler);
	}

	debug(message: string, error?: unknown): void {
		this.log("debug", message, error);
	}

	info(message: string, error?: unknown): void {
		this.log("info", message, error);
	}

	warn(message: string, error?: unknown): void {
		this.log("warn", message, error);
	}

	error(message: string, error?: unknown): void {
		this.log("error", message, error);
	}

	fatal(message: string, error?: unknown): void {
		this.log("fatal", message, error);
	}

	/** 重大度を失敗の種類から決めるときに使う。決まっているなら、重大度の名前のメソッドを使う。 */
	log(level: LogLevel, message: string, error?: unknown): void {
		const record: LogRecord = {level, time: new Date(), message, error};
		for (const handler of this.handlers) {
			if (isLevelAtLeast(level, handler.minLevel)) handler.write(record);
		}
	}
}
