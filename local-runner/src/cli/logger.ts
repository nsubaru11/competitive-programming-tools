import {errorDetails, Logger} from "@cp-tools/shared";

/**
 * CLI の記録の窓口。普段は出力先が無いので何も出さず、--verbose を付けたときだけ標準エラー出力に出す。
 * 結果やエラーの案内は、ここを通さずに console で表示する。
 */
export const logger = new Logger();

/** --verbose を付けたときに呼ぶ。すべての記録を、例外のスタックと一緒に標準エラー出力へ出す。 */
export function enableVerbose(): void {
	logger.addHandler({
		minLevel: "debug",
		write({level, message, error}) {
			const details = error === undefined ? "" : `\n${errorDetails(error)}`;
			process.stderr.write(`[${level.toUpperCase()}] ${message}${details}\n`);
		},
	});
}
