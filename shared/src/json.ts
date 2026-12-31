import {isPlainObject} from "./utils";

export function safeJsonParse<T>(text: unknown, fallback: T): T {
	if (typeof text !== "string") return fallback;
	try {
		return JSON.parse(text) as T;
	} catch {
		return fallback;
	}
}

export function parseStoredObject<T extends Record<string, unknown>>(raw: unknown): Partial<T> {
	const value = typeof raw === "string" ? safeJsonParse<unknown>(raw, null) : raw;
	return isPlainObject(value) ? value as Partial<T> : {};
}
