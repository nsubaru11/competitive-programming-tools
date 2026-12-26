import {AppError, type AppErrorOptions, type ErrorKind, errorText} from "@cp-tools/shared";
import type {MessageKey, Translate} from "@catalog/messages";

/** 失敗を見分ける名前と、通知に出す文。 */
const MESSAGES = {
	/** 未設定か、接続できない。知らせずに、代わりの処理へ進む。 */
	UNREACHABLE: null,
	/** 変換かヘッダーのリクエストの途中で切れた。サーバーが動いているかもしれないので、代わりの変換はしない。 */
	CONNECTION_LOST: "localRunner.connectionLost",
	/** 処理の間に、設定の URL が変わった。 */
	URL_CHANGED: "localRunner.urlChanged",
	/** 応答の形が違う。ほかのサーバーにつながっていることがある。 */
	INVALID_RESPONSE: "localRunner.invalidResponse",
	/** 提出用の変換とヘッダーの API が無い古い版。 */
	UNSUPPORTED_VERSION: "localRunner.unsupportedVersion",
} as const satisfies Readonly<Record<string, MessageKey | null>>;

type LocalRunnerErrorCode = keyof typeof MESSAGES;

type LocalRunnerErrorOptions = AppErrorOptions & {
	/** サーバーが返した失敗には付けない。 */
	readonly code?: LocalRunnerErrorCode;
	/** false なら、同じことをすでに知らせている。 */
	readonly notify?: boolean;
};

/** 連携サーバーを使えなかった。 */
export class LocalRunnerError extends AppError {
	declare readonly code: LocalRunnerErrorCode | undefined;
	readonly notify: boolean;

	constructor(kind: ErrorKind, message: string, {notify = true, ...options}: LocalRunnerErrorOptions = {}) {
		super(kind, message, options);
		this.notify = notify;
	}
}

export function isUnreachable(error: unknown): boolean {
	return error instanceof LocalRunnerError && error.code === "UNREACHABLE";
}

/** 通知に出す理由。サーバーが返した理由は、そのままの文を使う。 */
export function localRunnerErrorText(error: LocalRunnerError, translate: Translate): string {
	const key = error.code && MESSAGES[error.code];
	return key ? translate(key) : errorText(error);
}
