import {isPlainObject} from "@cp-tools/shared";
import {isRecordOf, isString} from "@domain/validation/guards";

export const builtins = ["local", "judge", "browser", "godbolt", "judge0", "paiza", "wandbox"] as const;
export type Builtin = typeof builtins[number];
/** Judge0 と Compiler Explorer の表示名。組み込みの実行先の識別子は、API の名前と同じ。 */
export const SERVER_NAMES = {judge0: "Judge0", godbolt: "Compiler Explorer"} as const;

/** 利用者が URL で追加した実行先。 */
export type Endpoint = {
	readonly api: "local" | "judge0" | "godbolt";
	readonly url: string;
	readonly compiler: string;
	readonly disabled?: "yes";
};
export type RunnerTarget = Builtin | Endpoint;
export type RunnerOrders = Record<string, readonly RunnerTarget[]>;
export type RunnerKey = Builtin | `url:${string}`;

/** 保存した指定がすべて読めないときに使う。外したかもしれない外部サービスには送らない。 */
export const FALLBACK: readonly RunnerTarget[] = ["local", "judge", "browser"];

/**
 * C++ の ACL 対応。実行環境ごとに、実装で決めた固定の値を返す。
 * Compiler Explorer の API には、サーバーによらず使うヘッダーを添えて送るので、追加した URL でも対応にする。
 * 連携サーバーと追加した Judge0 は、ACL に対応するかが利用者のサーバーで決まり、CP Toolkit は責任を持たないので不明にする。
 */
export function aclSupport(kind: RunnerKey, label?: string): "supported" | "unsupported" | "unknown" {
	if (kind === "godbolt" || kind === "wandbox" || kind.startsWith("url:godbolt:")) return "supported";
	// AtCoder のコードテスト。C++ IOI-Style だけが ACL を持たない
	if (kind === "judge") {
		if (!label || /^(C\+\+\d+|cLay)\b/.test(label)) return "supported";
		return /^C\+\+ IOI-Style/.test(label) ? "unsupported" : "unknown";
	}
	if (kind === "judge0" || kind === "paiza") return "unsupported";
	return "unknown";
}

export function targetKey(target: RunnerTarget): RunnerKey {
	return typeof target === "string" ? target : `url:${target.api}:${target.compiler}:${target.url}`;
}

export function validCompiler(api: Endpoint["api"], compiler: string): boolean {
	if (api === "judge0") return /^[1-9]\d{0,8}$/.test(compiler);
	if (api === "godbolt") return /^[a-zA-Z0-9_-]+$/.test(compiler);
	return !/[\r\n:]/.test(compiler);
}

function isTarget(value: unknown): value is RunnerTarget {
	if (typeof value === "string") return builtins.some(kind => value === kind);
	if (!isRecordOf(isString)(value)) return false;
	const {api, url, compiler} = value;
	return (api === "local" || api === "judge0" || api === "godbolt")
		&& (value.disabled === undefined || value.disabled === "yes")
		&& !!url && /^https?:\/\/[^\s?#@\\]+$/.test(url)
		&& compiler !== undefined && validCompiler(api, compiler);
}

function readOrder(value: unknown): readonly RunnerTarget[] {
	const targets = Array.isArray(value) ? value.filter(isTarget) : [];
	const unique = [...new Map(targets.map(target => [targetKey(target), target])).values()];
	return unique.length > 0 ? unique : FALLBACK;
}

/** 言語ごとに読み、誤った指定があっても、ほかの言語の設定は残す。 */
export function readRunnerOrders(value: unknown): RunnerOrders | undefined {
	if (typeof value !== "string") return undefined;
	try {
		const parsed: unknown = JSON.parse(value);
		if (!isPlainObject(parsed)) return undefined;
		// 3.6.0 開発版の全言語設定は使わず、言語ごとの指定だけを引き継ぐ。
		return Object.fromEntries(Object.entries(parsed).flatMap(([id, order]) => id === "" ? [] : [[id, readOrder(order)]]));
	} catch {
		return undefined;
	}
}

export function runnerOrder(orders: RunnerOrders, family: string | null, defaults: readonly RunnerTarget[]): readonly RunnerTarget[] {
	return family && Object.hasOwn(orders, family) ? orders[family]! : defaults;
}

export function isActive(target: RunnerTarget): boolean {
	return typeof target === "string" || !target.disabled;
}

export function storedOrderValue(options: unknown): unknown {
	return options && typeof options === "object" && "runnerOrder" in options ? options.runnerOrder : "{}";
}

type RunnerPolicy = {
	/** 保存した優先順。壊れていれば undefined。 */
	readonly orders: RunnerOrders | undefined;
	/** 外部サービスに送ってよいか。 */
	readonly external: boolean;
	/** 内部エラーのときに別の実行先を試すか。 */
	readonly retry: boolean;
};

/** 未設定と破損を区別し、破損時は外部サービスを使わない。 */
export function runnerPolicy(read: () => unknown): () => RunnerPolicy {
	let previous: unknown;
	let orders: RunnerOrders | undefined;
	return () => {
		const options = read();
		const raw = storedOrderValue(options);
		if (previous !== raw) {
			previous = raw;
			orders = readRunnerOrders(raw);
		}
		return {
			orders,
			external: !!orders && !(options && typeof options === "object" && "external" in options && options.external === false),
			retry: !(options && typeof options === "object" && "retry" in options && options.retry === false),
		};
	};
}
