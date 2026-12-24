import {AppError, errorMessage} from "@cp-tools/shared";

/** 応答が届かなかった失敗。peer には、利用者に見せる接続先の名前を渡す。 */
export function connectionFailure(peer: string, cause: unknown): AppError {
	return new AppError("external", `Could not connect to ${peer}: ${errorMessage(cause)}`, {
		hint: "Check the network connection.",
		retryable: true,
		cause,
	});
}
