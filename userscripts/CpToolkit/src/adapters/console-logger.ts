import type {LogHandler, LogLevel} from "@cp-tools/shared";

/** console に fatal は無いので、error に出す。 */
const METHODS = {debug: "debug", info: "info", warn: "warn", error: "error", fatal: "error"} as const satisfies Record<LogLevel, string>;

/** ブラウザの console。例外はそのまま渡し、スタックと元の例外の表示を console に任せる。 */
export function consoleHandler(prefix: string, minLevel: LogLevel): LogHandler {
	return {
		minLevel,
		write({level, message, error}) {
			console[METHODS[level]](`[${prefix}] ${message}`, ...(error === undefined ? [] : [error]));
		},
	};
}
