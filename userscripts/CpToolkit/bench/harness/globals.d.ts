// ブラウザの中へ注入するスクリプト（page/gm-shim.js、page/dom-trace.js）が置くグローバル。
// page.evaluate の中でだけ参照する。
declare var __us: {sync: unknown; started: Record<string, unknown>; errors: Array<{id: string}>; gmxhr: unknown} | undefined;
declare var __lt: {n: number; total: number; max?: number} | undefined;

interface Window {
	__us?: typeof __us;
	__lt?: typeof __lt;
	__trace?: {dump(): import("./types.ts").DomTrace};
}

// Tampermonkey の拡張のサービスワーカーの中でだけ参照する。
declare var chrome: {userScripts: {getScripts(): Promise<unknown[]>}};
