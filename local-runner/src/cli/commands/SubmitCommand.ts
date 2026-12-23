import {SETTINGS} from "../../config";
import * as color from "../../utils/color";
import * as atcoder from "../atcoder";
import {logger} from "../logger";
import {TaskCommand, type TaskRunContext} from "./TaskCommand";

/** サンプルが全 AC なら（-f 指定時は非 AC でも）AtCoder へ提出し、結果をポーリング表示する。 */
export class SubmitCommand extends TaskCommand {
	readonly name = "submit";
	readonly summary = "test the samples and submit to AtCoder";
	readonly usage = [
		["submit [options] <taskScreenName> <sourceFile>"],
		["submit [options] <sourceFile>", "infer from folder and file name; extension optional"],
	] as const;
	protected readonly allowForce = true;
	protected readonly debug = false;

	protected async onSamplesComplete({task, language, transformed, allAccepted, force}: TaskRunContext): Promise<number> {
		if (!allAccepted) {
			if (!force) {
				console.log(color.colorizeWarning("Not submitted, because not every sample is AC. Use -f/--force to submit anyway.", "cli"));
				return 5;
			}
			console.log(color.colorizeWarning("Warning: submitting although not every sample is AC (-f/--force).", "cli"));
		}

		const cookieHeader = atcoder.toCookieHeader();
		const submitResult = await atcoder.submitToAtCoder(task, transformed, cookieHeader, language);

		const {submissionId, submissionUrl} = submitResult;
		if (submitResult.trackingUnavailable) {
			// 提出が受け付けられたかを確かめられないときは、別の提出の結果を表示しないよう、追跡せずに一覧を示す。
			console.log(color.colorizeWarning(`The code was sent, but the new submission was not found in the list. Check whether it was accepted: ${submissionUrl}`, "cli"));
			return 9;
		}

		// ここまで来れば提出自体は成功している。以降の結果ポーリングが失敗しても
		// 「提出は成功」を明示し、提出 ID/URL を必ず表示して専用終了コードで返す。
		try {
			const finalResult = await atcoder.pollSubmissionFinal(task.contestId, submissionId, cookieHeader);
			if (finalResult === null) {
				console.log(color.colorizeWarning(`Submitted, but still being judged after ${SETTINGS.atcoder.resultWaitMs / 1000}s ("atcoder.resultWaitMs"). See the result: ${submissionUrl}`, "cli"));
				return 8;
			}
			console.log(
				`Result: ${color.colorizeStatus(finalResult.status)} | ID: ${submissionId} | Exec: ${atcoder.formatMetricValue(finalResult.execTime)} | Memory: ${atcoder.formatMetricValue(finalResult.memory)} | URL: ${submissionUrl}`,
			);
			return finalResult.status === "AC" ? 0 : 8;
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			console.log(`${color.colorizeSuccess("Submitted", "cli")} (ID: ${submissionId} | URL: ${submissionUrl}), but the result could not be read: ${message}`);
			logger.debug("Could not read the result of the submission", error);
			return 9;
		}
	}
}
