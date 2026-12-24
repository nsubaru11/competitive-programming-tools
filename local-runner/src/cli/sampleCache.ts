import fs from "node:fs";
import path from "node:path";
import {CLI_CONFIG} from "../config";
import type {SamplePair, Task} from "../types";
import {logger} from "./logger";

/**
 * AtCoder のサンプルケース（パース済み {@link SamplePair}[]）を永続キャッシュする。
 *
 * 設計方針:
 * - 生 HTML ではなく抽出後のサンプルのみを保存する（1件あたり概ね数 KB）。
 * - サンプルは問題確定後ほぼ不変なので TTL は設けない。
 * - キーは taskScreenName（例：abc463_d）をファイル名に使う。AtCoder の screen name は
 *   英数字とアンダースコアのみだが、安全のため不正文字は "_" に正規化する（sha256 は不要）。
 * - 保存先は ~/.atcoder/cache/samples/。Local Runner サーバー（HTTP デーモン）とは独立した
 *   CLI 側データなので、`stop` でサーバーを止めても削除しない。明示的な `cache clear` で消す。
 */

const CACHE_FORMAT_VERSION = 4;

/** 問題ページから読み取った、判定に使うもの。 */
export type CachedTaskData = {
	samples: SamplePair[];
	/** 実行時間制限（ms）。ページから読めなければ undefined。 */
	timeLimitMs?: number;
	/** 問題文が認める誤差。認めると書いていなければ undefined。 */
	allowableError?: number;
};

type SampleCacheFile = CachedTaskData & {
	version: number;
	taskScreenName: string;
	fetchedAt: number;
};

function isCacheEnabled(): boolean {
	return CLI_CONFIG.sampleCacheEnabled;
}

function resolveHomeDir(): string {
	return process.env.USERPROFILE || process.env.HOME || "";
}

/** サンプルキャッシュのディレクトリ（~/.atcoder/cache/samples）。home 不明時は空文字。 */
export function getSampleCacheDir(): string {
	const home = resolveHomeDir();
	return home ? path.join(home, CLI_CONFIG.sampleCacheDirRelative) : "";
}

/** taskScreenName をファイル名として安全な形に正規化する。 */
function safeKey(taskScreenName: string): string {
	return taskScreenName.replace(/[^a-zA-Z0-9_.-]/g, "_");
}

function cacheFilePath(taskScreenName: string): string {
	const dir = getSampleCacheDir();
	return dir ? path.join(dir, `${safeKey(taskScreenName)}.json`) : "";
}

/** 問題ページから取ったサンプルの形か。1件以上あり、各要素が番号、入力、期待出力を持つ。 */
function isValidSamples(samples: unknown): samples is SamplePair[] {
	return Array.isArray(samples) && samples.length > 0 && samples.every(sample =>
		typeof sample === "object" && sample !== null
		&& Number.isSafeInteger(sample.index) && sample.index > 0
		&& typeof sample.input === "string" && typeof sample.expectedOutput === "string");
}

function positiveNumber(value: unknown): number | undefined {
	return typeof value === "number" && value > 0 ? value : undefined;
}

/** キャッシュから、問題ページで読み取ったものを読む。無効・不在・壊れている場合は null。 */
export function readCachedSamples(task: Task): CachedTaskData | null {
	if (!isCacheEnabled()) return null;
	const file = cacheFilePath(task.taskScreenName);
	if (!file) return null;
	try {
		const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as SampleCacheFile;
		if (parsed.version !== CACHE_FORMAT_VERSION) return null;
		// 壊れたキャッシュ（空、期待出力の無い要素）で提出前の判定を通さないよう、問題ページから取り直す。
		if (!isValidSamples(parsed.samples)) return null;
		return {
			samples: parsed.samples,
			timeLimitMs: positiveNumber(parsed.timeLimitMs),
			allowableError: positiveNumber(parsed.allowableError),
		};
	} catch {
		return null;
	}
}

/** 問題ページで読み取ったものをキャッシュへ保存する。失敗しても致命的ではないので握り潰す。 */
export function writeCachedSamples(task: Task, data: CachedTaskData): void {
	if (!isCacheEnabled()) return;
	if (!data.samples.length) return; // 空サンプルはキャッシュしない（取得失敗時の取りこぼし防止）
	const dir = getSampleCacheDir();
	const file = cacheFilePath(task.taskScreenName);
	if (!dir || !file) return;
	const payload: SampleCacheFile = {
		version: CACHE_FORMAT_VERSION,
		taskScreenName: task.taskScreenName,
		fetchedAt: Date.now(),
		...data,
	};
	try {
		fs.mkdirSync(dir, {recursive: true});
		fs.writeFileSync(file, JSON.stringify(payload), "utf8");
		pruneIfNeeded(dir);
	} catch (error) {
		// 本処理には影響させない
		logger.debug("Could not save the samples to the cache", error);
	}
}

/** フォルダにある、キャッシュのファイル名（.json）。 */
function jsonNames(dir: string): string[] {
	return fs.readdirSync(dir).filter(name => name.endsWith(".json"));
}

/** エントリ数が上限を超えたら、古いもの（mtime 昇順）から削除して上限に収める。 */
function pruneIfNeeded(dir: string): void {
	const max = CLI_CONFIG.sampleCacheMaxEntries;
	if (!Number.isFinite(max) || max <= 0) return;
	let entries: Array<{file: string; mtimeMs: number}>;
	try {
		entries = jsonNames(dir)
			.map(name => {
				const full = path.join(dir, name);
				return {file: full, mtimeMs: fs.statSync(full).mtimeMs};
			});
	} catch {
		return;
	}
	if (entries.length <= max) return;
	entries.sort((a, b) => a.mtimeMs - b.mtimeMs);
	for (const {file} of entries.slice(0, entries.length - max)) {
		try {
			fs.rmSync(file, {force: true});
		} catch {
			// 個別削除失敗は無視
		}
	}
}

/** キャッシュがある問題の taskScreenName。 */
export function listCachedTasks(): string[] {
	const dir = getSampleCacheDir();
	if (!dir) return [];
	try {
		return jsonNames(dir).map(name => name.slice(0, -".json".length));
	} catch {
		return [];
	}
}

/** 指定タスクのキャッシュ1件を削除する。削除できたら true、対象が無ければ false。 */
export function clearSampleCacheForTask(taskScreenName: string): boolean {
	const file = cacheFilePath(taskScreenName);
	if (!file || !fs.existsSync(file)) return false;
	try {
		fs.rmSync(file, {force: true});
		return true;
	} catch {
		return false;
	}
}

/** キャッシュを全削除する。削除した件数を返す。 */
export function clearSampleCache(): number {
	const dir = getSampleCacheDir();
	if (!dir || !fs.existsSync(dir)) return 0;
	let removed = 0;
	try {
		for (const name of jsonNames(dir)) {
			try {
				fs.rmSync(path.join(dir, name), {force: true});
				removed++;
			} catch {
				// 個別削除失敗は無視
			}
		}
	} catch {
		// ディレクトリ読み取り失敗は 0 件扱い
	}
	return removed;
}
