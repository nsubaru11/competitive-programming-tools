import {errorKind, errorText} from "@cp-tools/shared";
import {colorizeError, colorizeWarning} from "../utils/color";
import {logger} from "./logger";

// 結果のほかに利用者へ知らせること。結果（標準出力）をファイルやパイプへ渡しても混ざらないよう、標準エラー出力に出す。

const ISSUES_URL = "https://github.com/nsubaru11/competitive-programming-tools/issues";

/** 処理は続けるか、終わっているが、知らせておくこと。 */
export function printWarning(message: string): void {
	console.error(colorizeWarning(`Warning: ${message}`, "cli"));
}

/** 失敗の理由と、次にすること。利用者に直せない失敗には、報告のしかたを添える。 */
export function printError(error: unknown): void {
	console.error(colorizeError(`Error: ${errorText(error)}`, "cli"));
	if (errorKind(error) === "internal") {
		console.error("  This looks like a bug in Local Runner. See the details with --verbose and in the server log (lr status shows its path).");
		console.error("  Check the logs for personal or sensitive information before sharing them.");
		console.error(`  Report the issue at ${ISSUES_URL}`);
	}
	logger.debug("Details of the error", error);
}
