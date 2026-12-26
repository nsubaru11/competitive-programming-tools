import {isPlainObject} from "./utils";
import type {LogLevel} from "./logger";

/**
 * 失敗の種類。誰が直すかで分ける。
 * - `usage`：コマンドの書き方か、リクエストの形が違う
 * - `input`：解答、設定、問題の指定など、利用者が渡したものに誤りがある
 * - `environment`：この PC に足りないものがあるか、ほかのプログラムと競合している
 * - `external`：ジャッジサイトや GitHub など、通信の相手に原因がある
 * - `internal`：このツールの不具合
 */
export type ErrorKind = "usage" | "input" | "environment" | "external" | "internal";

export type AppErrorOptions = {
	/** 利用者が次にすること。 */
	readonly hint?: string | undefined;
	/** プログラムが見分けるための名前（大文字と下線）。見分ける必要のある失敗だけに付ける。 */
	readonly code?: string | undefined;
	/** 同じことをもう一度試すと、直ることがあるか。省略時は false。 */
	readonly retryable?: boolean;
	/** もとの例外。記録と --verbose にだけ出す。 */
	readonly cause?: unknown;
};

/**
 * 起こることを想定した失敗。message には何が起きたか、hint には次にすることを書く。
 * 起こらないはずの失敗には使わず、素の Error を投げる。{@link errorKind} は素の Error を不具合とみなす。
 */
export class AppError extends Error {
	readonly kind: ErrorKind;
	readonly hint: string | undefined;
	readonly code: string | undefined;
	readonly retryable: boolean;

	constructor(kind: ErrorKind, message: string, {hint, code, retryable = false, cause}: AppErrorOptions = {}) {
		super(message, cause === undefined ? undefined : {cause});
		this.name = new.target.name;
		this.kind = kind;
		this.hint = hint;
		this.code = code;
		this.retryable = retryable;
	}
}

/** ファイルを開けないなど、OS が返した失敗か。 */
function isSystemError(error: unknown): boolean {
	return error instanceof Error && typeof (error as {syscall?: unknown}).syscall === "string";
}

export function errorKind(error: unknown): ErrorKind {
	if (error instanceof AppError) return error.kind;
	return isSystemError(error) ? "environment" : "internal";
}

const LEVELS: Readonly<Record<ErrorKind, LogLevel>> = {
	usage: "info",
	input: "info",
	environment: "warn",
	external: "warn",
	internal: "error",
};

/** 失敗を記録するときの重大度。利用者が直す失敗は、このツールの異常ではないので info にする。 */
export function errorLevel(error: unknown): LogLevel {
	return LEVELS[errorKind(error)];
}

/** 失敗を JSON で渡すときの形。元の例外とスタックは、相手に見せないので含めない。 */
export type ErrorInfo = {
	readonly kind: ErrorKind;
	readonly message: string;
	readonly hint?: string;
	readonly code?: string;
	readonly retryable: boolean;
};

export function toErrorInfo(error: unknown): ErrorInfo {
	// Error でない値は、何が入っているか分からないので、中身を渡さない
	const message = error instanceof Error ? error.message : "Unknown error.";
	if (!(error instanceof AppError)) return {kind: errorKind(error), message, retryable: false};
	const {kind, hint, code, retryable} = error;
	return {kind, message, ...(hint !== undefined && {hint}), ...(code !== undefined && {code}), retryable};
}

/** 受け取った {@link ErrorInfo} を例外に戻す。形が違えば null。 */
export function fromErrorInfo(value: unknown): AppError | null {
	if (!isPlainObject(value) || typeof value.message !== "string" || !Object.hasOwn(LEVELS, String(value.kind))) return null;
	return new AppError(value.kind as ErrorKind, value.message, {
		hint: typeof value.hint === "string" ? value.hint : undefined,
		code: typeof value.code === "string" ? value.code : undefined,
		retryable: value.retryable === true,
	});
}

/** 元の例外をたどる深さの上限。cause が循環していても止まるようにする。 */
const MAX_CAUSES = 5;

/** 例外の文。Error でない値は、そのまま文字列にする。 */
export function errorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

/** 利用者に見せる文。次にすることがあれば、次の行に字下げして続ける。 */
export function errorText(error: unknown): string {
	const message = errorMessage(error);
	return error instanceof AppError && error.hint ? `${message}\n  ${error.hint}` : message;
}

/** 原因を調べるための詳細。スタックと、cause でつながる元の例外を並べる。利用者への案内には使わない。 */
export function errorDetails(error: unknown): string {
	const parts: string[] = [];
	let current = error;
	while (current !== undefined && parts.length < MAX_CAUSES) {
		const text = current instanceof Error ? current.stack || `${current.name}: ${current.message}` : String(current);
		parts.push(parts.length === 0 ? text : `Caused by: ${text}`);
		current = current instanceof Error ? current.cause : undefined;
	}
	return parts.join("\n");
}
