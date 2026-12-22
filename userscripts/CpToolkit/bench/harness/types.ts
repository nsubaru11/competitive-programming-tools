// 計測の各ファイルが共有する型。実行時の挙動は持たない。

/** 計測の1工程（モードごとの回数、ページ、条件） */
export interface Step {
	mode: string;
	n: number;
	throttle: number;
	pages: string[];
	conds: string[];
	idleMs?: number;
}

/** 計画の元になる工程の定義（ページと条件はプロファイルから決まる） */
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
	/** utime + stime（クロック数） */
	ticks: number;
	/** 起動時刻（クロック数） */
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

/** 比較の対応表（suites/equivalent.json）の1項目。ダウンロード元と SHA-256 を持つ */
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

/** 数値の指標（Performance.getMetrics など） */
export type Metrics = Record<string, number>;

/** ページの中で集めた DOM 操作の記録 */
export interface DomTrace {
	/** [`${要素}|${呼び出し元}|${操作}`, 回数] */
	ops: Array<[string, number]>;
	/** [`${呼び出し元}|${API}`, 集計] */
	calls: Array<[string, {n: number; scanned: number; returned: number}]>;
	callers: string[];
	/** [呼び出し元の番号, 強制レイアウトの疑いの回数] */
	forced: Array<[number, number]>;
}

/** ページの中から読み出した状態 */
export interface PageInfo {
	us?: {sync: unknown; started: string[]; errors: Array<{id: string}>; gmxhr: unknown} | null;
	marker?: string | null;
	longtasks?: {n: number; total: number; max?: number};
	dcl?: number;
	load?: number;
	nodes?: number;
	trace?: DomTrace;
}

/** DOM 操作の記録を持つ試行 */
export type TraceRow = TrialRow & {page_: PageInfo & {trace: DomTrace}};

/** CDP のコールフレーム */
export interface CallFrame {
	functionName: string;
	scriptId: string;
	url: string;
	lineNumber: number;
	columnNumber: number;
}

/** Profiler.stop が返す CPU プロファイル */
export interface CpuProfile {
	nodes: Array<{id: number; callFrame: CallFrame; children?: number[]}>;
	samples: number[];
	timeDeltas: number[];
}

/** HeapProfiler.getSamplingProfile が返すヒーププロファイルの節 */
export interface HeapNode {
	callFrame: CallFrame;
	selfSize: number;
	children: HeapNode[];
}

/** 計測した1試行（JSONL の1行） */
export interface TrialRow extends TrialKey {
	mode: string;
	throttle: number;
	failed?: string;
	scripts?: string[];
	ran?: string[];
	installed?: number;
	loadWall?: number;
	metrics?: Metrics;
	afterGc?: Metrics;
	domCounters?: unknown;
	byBucket?: Record<string, number>;
	toolkitStacks?: Record<string, number>;
	heapByBucket?: Record<string, number>;
	heapToolkitStacks?: Record<string, number>;
	toolkitLineOffset?: number | null;
	idleMs?: number;
	idle?: Metrics;
	idleRequests?: number;
	idleClarResponses?: number;
	idleProcs?: Record<string, ProcBucket> | null;
	procs?: Record<string, ProcBucket> | null;
	hoverMs?: number | null;
	pasteMs?: number | null;
	offline?: Record<string, boolean>;
	pageErrors?: string[];
	page_?: PageInfo;
}

/** 比較する1つの条件（どのスクリプトを入れるか） */
export interface Condition {
	label: string;
	scripts: Userscript[];
	features?: string[];
	excluded?: string[];
	toolkitFile?: string;
}

export type Conditions = Record<string, Condition>;

/** 1つの工程の結果（工程と、その試行の行） */
export interface Group {
	step: Step;
	rows: TrialRow[];
}

/** ページごとの中央値の差の合計（ブートストラップの95%区間つき） */
export interface Difference {
	compared: string;
	reference: string;
	value: number;
	low: number;
	high: number;
}

/** summary.json の1行（ページ・指標・条件ごとの集計） */
export interface SummaryRow {
	page: string;
	mode: string;
	throttle?: number;
	cond: string;
	median: number | null;
	min: number | null;
	max: number | null;
	runs: number;
	observations?: number;
	scripts?: string[];
	checks?: Record<string, number>;
	overhead: number | null;
}

/** run.json に保存する、計測条件の同一性を確かめる記録 */
export interface Identity {
	profile: string;
	ref: string;
	before: string | null;
	steps: Step[];
	seed: number;
	out: string;
	trials: number;
	samplingSeconds: number;
	recording?: string;
	suiteHash?: string;
	traceTrials?: number;
	bun: string;
	playwright: string;
	os: string;
	cpu?: string;
	cores: number;
	chromium: string;
	tampermonkey: string;
	extensionHash: string;
	harness: string;
	legacy: string | null;
	trace: boolean;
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
