// 計測の各ファイルが共有する型。実行時の挙動は持たない。

/** 計測の1工程(モードごとの回数、ページ、条件) */
export interface Step {
	mode: string;
	n: number;
	throttle: number;
	pages: string[];
	conds: string[];
	idleMs?: number;
}

/** 計画の元になる工程の定義(ページと条件はプロファイルから決まる) */
export interface StepSpec {
	mode: string;
	n: number;
	throttle: number;
	only?: string[];
	idleMs?: number;
}

/** 1回の試行を一意に決める組 */
export interface TrialKey {
	cond: string;
	page: string;
	iteration: number;
}

/** /proc から読んだ1プロセスの情報 */
export interface ProcStat {
	ppid: number;
	/** utime + stime(クロック数) */
	ticks: number;
	/** 起動時刻(クロック数) */
	start: number;
}

export type ProcKind = "browser" | "renderer" | "extension" | "gpu" | "utility" | "other";

export interface ProcSnapshot extends ProcStat {
	pid: number;
	kind: ProcKind;
	uss: number | null;
}

export interface ProcBucket {
	cpu_ms: number | null;
	uss_kb: number | null;
	n: number;
}

/** 比較の対応表(suites/equivalent.json)の1項目。ダウンロード元と SHA-256 を持つ */
export interface SuiteEntry {
	id: string;
	url: string;
	sha256: string;
	version?: string;
}

export type FeatureStatus = "matched" | "partial" | "unmatched" | "internal";

export interface SuiteFeature {
	scope: string;
	status: FeatureStatus;
	scripts: string[];
	note: string;
}

export interface Suite {
	version: number;
	features: Record<string, SuiteFeature>;
	scripts: SuiteEntry[];
	requires: SuiteEntry[];
}

/** legacy.lock.json の @require の項目 */
export interface LockRequire {
	url: string;
	file: string;
	sha256: string;
}

/** ヘッダーを読んだ UserScript */
export interface Userscript {
	id: string;
	name: string;
	version: string;
	runAt: string;
	match: string[];
	include: string[];
	exclude: string[];
	require: string[];
	grant: string[];
	code: string;
	/** Tampermonkey の保存領域に最初から入れておく値 */
	store?: {settings?: unknown};
}
