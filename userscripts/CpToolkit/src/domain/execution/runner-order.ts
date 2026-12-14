import {isRecordOf, isString} from "@domain/validation/guards";

export const builtins = ["local", "judge", "browser", "paiza", "wandbox"] as const;
export type Builtin = typeof builtins[number];
export type Endpoint = {
	readonly api: "local" | "judge0" | "godbolt";
	readonly url: string;
	readonly compiler: string;
};
export type RunnerTarget = Builtin | Endpoint;
export type RunnerOrders = Record<string, readonly RunnerTarget[]>;
export type RunnerKey = Builtin | `url:${string}`;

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
		&& !!url && /^https?:\/\/[^\s?#@\\]+$/.test(url)
		&& compiler !== undefined && validCompiler(api, compiler);
}

function isOrder(value: unknown): value is readonly RunnerTarget[] {
	return Array.isArray(value) && value.length > 0 && value.every(isTarget)
		&& new Set(value.map(targetKey)).size === value.length;
}

export function readRunnerOrders(value: unknown): RunnerOrders | undefined {
	if (typeof value !== "string") return undefined;
	try {
		const parsed: unknown = JSON.parse(value);
		if (!isRecordOf(isOrder)(parsed)) return undefined;
		// 3.6.0 開発版の全言語設定は使わず、言語ごとの指定だけを引き継ぐ。
		return Object.fromEntries(Object.entries(parsed).filter(([id]) => id !== ""));
	} catch {
		return undefined;
	}
}

export function runnerOrder(orders: RunnerOrders, family: string | null): readonly RunnerTarget[] {
	if (family && Object.hasOwn(orders, family)) return orders[family]!;
	return family === "python3" || family === "text" ? ["local", "judge", "browser"] : ["local", "judge"];
}
