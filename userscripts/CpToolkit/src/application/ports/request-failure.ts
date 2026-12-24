import {AppError} from "@cp-tools/shared";

/** 回数の制限に達した。 */
const RATE_LIMITED = "RATE_LIMITED";
/** 応答を待ち切れなかった。 */
const TIMED_OUT = "TIMED_OUT";

/** 通信の相手が、失敗の HTTP の状態を返した。 */
export function httpFailure(message: string, status: number): AppError {
	return new AppError("external", message, {code: status === 429 ? RATE_LIMITED : undefined});
}

export function timeoutFailure(message: string, cause?: unknown): AppError {
	return new AppError("external", message, {code: TIMED_OUT, cause});
}

/** 送り直しても相手の負荷が増えるだけの失敗か。ほかの失敗に包まれていれば、元の失敗で決める。 */
export function cannotRetry(error: unknown): boolean {
	return error instanceof AppError && (error.code === RATE_LIMITED || error.code === TIMED_OUT || cannotRetry(error.cause));
}
