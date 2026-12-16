import {createHash} from "node:crypto";
import {existsSync, mkdirSync, readFileSync, renameSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import {BENCH, WORK} from "./paths.ts";
import type {Suite, SuiteEntry} from "./types.ts";

export const standardSuite = join(BENCH, "suites", "equivalent.json");
const digest = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

export function readSuite(path: string): {suite: Suite; raw: Buffer; hash: string} {
	const raw = readFileSync(path);
	const suite: Suite = JSON.parse(raw.toString("utf8"));
	const entries = [...suite.scripts, ...suite.requires];
	const scriptIds = new Set(suite.scripts.map(({id}) => id));
	const features = Object.entries(suite.features);
	const used = new Set(features.flatMap(([, feature]) => feature.scripts));
	if (suite.version !== 1 || new Set(entries.map(({id}) => id)).size !== entries.length
		|| suite.scripts.some(({version}) => typeof version !== "string" || !version)
		|| features.some(([, feature]) => !["matched", "partial", "unmatched", "internal"].includes(feature.status)
			|| !feature.scope || !feature.note
			|| (feature.status === "matched") && !feature.scripts.length
			|| feature.scripts.some((id) => !scriptIds.has(id)))
		|| used.size !== scriptIds.size) throw new Error("個別スクリプト構成の対応表が不正です");
	for (const entry of entries) {
		if (!/^[a-z0-9-]+$/i.test(entry.id) || !/^https:\/\//.test(entry.url) || !/^[a-f0-9]{64}$/.test(entry.sha256)) {
			throw new Error("個別スクリプトの固定情報が不正です: " + entry.id);
		}
	}
	return {suite, raw, hash: digest(raw)};
}

export function validateCoverage(suite: Suite, features: string[]): void {
	const ids = Object.keys(suite.features);
	const missing = features.filter((id) => !ids.includes(id));
	const obsolete = ids.filter((id) => !features.includes(id));
	if (missing.length || obsolete.length) throw new Error(
		`比較対象の版と機能対応表が一致しません。対応表に追加: ${missing.join(", ")}。対応表から削除: ${obsolete.join(", ")}`);
}

export async function stageSuite(suite: Suite, output: string, assets: SuiteEntry[] = []): Promise<void> {
	mkdirSync(output, {recursive: true});
	const cache = join(WORK, "equivalent-cache");
	mkdirSync(cache, {recursive: true});
	await Promise.all([...suite.scripts, ...suite.requires, ...assets].map(async (entry) => {
		const cached = join(cache, entry.sha256);
		const cacheHit = existsSync(cached);
		let bytes: Buffer;
		if (cacheHit) bytes = readFileSync(cached);
		else {
			const response = await fetch(entry.url, {signal: AbortSignal.timeout(30000)});
			if (!response.ok) throw new Error(`${entry.id}: HTTP ${response.status}`);
			bytes = Buffer.from(await response.arrayBuffer());
		}
		if (digest(bytes) !== entry.sha256) throw new Error("SHA-256 が一致しません: " + entry.id);
		if (!cacheHit) {
			const pending = cached + "." + process.pid + "." + entry.id;
			writeFileSync(pending, bytes);
			renameSync(pending, cached);
		}
		writeFileSync(join(output, entry.id + ".user.js"), bytes);
	}));
}
