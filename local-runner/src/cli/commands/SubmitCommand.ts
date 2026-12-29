import {AppError, errorText} from "@cp-tools/shared";
import {SETTINGS} from "../../config";
import {requireOnline} from "../../runnerClient";
import type {SubmitResult} from "../../types";
import * as color from "../../utils/color";
import * as atcoder from "../atcoder";
import {logger} from "../logger";
import {printError, printWarning} from "../messages";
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
				printWarning("Not submitted, because not every sample is AC. Use -f/--force to submit anyway.");
				return 5;
			}
			printWarning("Submitting although not every sample is AC (-f/--force).");
		}

		await requireOnline("submit to AtCoder");
		const cookieHeader = atcoder.toCookieHeader();
		let submitResult: SubmitResult;
		try {
			submitResult = await atcoder.submitToAtCoder(task, transformed, cookieHeader, language);
		} catch (error) {
			if (!(error instanceof AppError) || error.code !== atcoder.SUBMISSION_UNCERTAIN) throw error;
			// 提出されたかもしれないので、提出していない失敗（1）とは終了コードを分ける
			printError(error);
			return 9;
		}

		const {submissionId, submissionUrl} = submitResult;
		if (submitResult.trackingUnavailable) {
			// 提出が受け付けられたかを確かめられないときは、別の提出の結果を表示しないよう、追跡せずに一覧を示す。
			printWarning(`The code was sent, but the new submission was not found in the list. Check whether it was accepted: ${submissionUrl}`);
			return 9;
		}

		// ここまで来れば提出自体は成功している。以降の結果ポーリングが失敗しても
		// 「提出は成功」を明示し、提出 ID/URL を必ず表示して専用終了コードで返す。
		try {
			const finalResult = await atcoder.pollSubmissionFinal(task.contestId, submissionId, cookieHeader);
			if (finalResult === null) {
				printWarning(`Submitted, but still being judged after ${SETTINGS.atcoder.resultWaitMs / 1000}s ("atcoder.resultWaitMs"). See the result: ${submissionUrl}`);
				return 8;
			}
			console.log(
				`Result: ${color.colorizeStatus(finalResult.status)} | ID: ${submissionId} | Exec: ${atcoder.formatMetricValue(finalResult.execTime)} | Memory: ${atcoder.formatMetricValue(finalResult.memory)} | URL: ${submissionUrl}`,
			);
			return finalResult.status === "AC" ? 0 : 8;
		} catch (error) {
			printWarning(`Submitted (ID: ${submissionId} | URL: ${submissionUrl}), but the result could not be read: ${errorText(error)}`);
			logger.debug("Could not read the result of the submission", error);
			return 9;
		}
	}
}
