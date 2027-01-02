import fs from "node:fs";
import path from "node:path";
import * as shared from "@cp-tools/shared";
import type {SamplePair} from "../types";

const INPUT_EXTS = [".in", ".txt", ".input"];
const OUTPUT_EXTS = [".out", ".output", ".ans", ".expected"];
const TEST_DIR_NAMES = ["tests", "test", "testcases", "sample", "samples", "judgedata"];

export type LocalSample = {read: (withExpected?: boolean) => SamplePair};

/** 名前の拡張子が、入力のファイルとして読むものなら true を返す。 */
export function isInputFile(name: string): boolean {
	return INPUT_EXTS.includes(path.extname(name).toLowerCase());
}

/** 名前の拡張子が、入力か出力のファイルとして読むものなら true を返す。 */
export function isSampleFile(name: string): boolean {
	return isInputFile(name) || OUTPUT_EXTS.includes(path.extname(name).toLowerCase());
}

/** 入出力ファイルの組だけを列挙し、本文は実行するときに読む。期待する出力を使わないなら、withExpected を false にする。 */
export function loadLocalSamples(sourceFilePath: string, testDir?: string, withExpected = true): LocalSample[] {
	const resolved = path.resolve(sourceFilePath);
	const stem = path.basename(resolved, path.extname(resolved));

	const candidateDirs = testDir
		? [path.resolve(testDir), path.join(path.resolve(testDir), stem)] // 直接指定（中の <stem>/ も見る）
		: buildAutoDirs(path.dirname(resolved), stem);

	const tried: string[] = [];
	for (const dir of candidateDirs) {
		tried.push(dir);
		if (!fs.statSync(dir, {throwIfNoEntry: false})?.isDirectory()) continue;
		const pairs = collectPairs(dir, withExpected);
		if (pairs.length > 0) return pairs;
	}
	throw new shared.AppError("input", `No sample files (.in and .out) were found. Looked in:\n  ${tried.join("\n  ")}`);
}

/** src/java のように言語別フォルダがある場合は src の親を、ほかはソースのフォルダの親をコンテストフォルダとして扱う。 */
function contestDir(sourceDir: string): string {
	const parent = path.dirname(sourceDir);
	return path.basename(parent).toLowerCase() === "src" ? path.dirname(parent) : parent; // 例：.../prelim2025
}

/** ソースの問題のフォルダ。入出力例と gen.json を置く。 */
export function problemFolder(sourceFilePath: string): string {
	const resolved = path.resolve(sourceFilePath);
	return path.join(contestDir(path.dirname(resolved)), path.basename(resolved, path.extname(resolved)));
}

function buildAutoDirs(sourceDir: string, stem: string): string[] {
	const root = contestDir(sourceDir);
	const dirs: string[] = [path.join(root, stem)]; // <root>/A（問題フォルダが src と並列のとき）
	for (const name of TEST_DIR_NAMES) {
		dirs.push(path.join(root, name));        // <root>/judgedata
		dirs.push(path.join(root, name, stem));  // <root>/judgedata/A
	}
	return [...new Set(dirs)];
}

function collectPairs(dir: string, checkOutputs: boolean): LocalSample[] {
	const inputs = new Map<string, string>();
	const outputs = new Map<string, string>();
	const duplicated: string[] = [];
	const add = (files: Map<string, string>, key: string, name: string, check: boolean): void => {
		const other = files.get(key);
		if (check && other !== undefined) duplicated.push(`${other}, ${name}`);
		files.set(key, name);
	};

	for (const name of fs.readdirSync(dir).sort()) {
		const ext = path.extname(name).toLowerCase();
		const key = name.slice(0, name.length - ext.length);
		if (INPUT_EXTS.includes(ext)) add(inputs, key, name, true);
		else if (OUTPUT_EXTS.includes(ext)) add(outputs, key, name, checkOutputs);
	}
	if (duplicated.length > 0) {
		throw new shared.AppError("input", `These files are for the same sample:\n  ${duplicated.join("\n  ")}\n  Folder: ${dir}`);
	}

	// 入力・出力どちらか一方しか無いケースも含める
	const collator = new Intl.Collator(undefined, {numeric: true, sensitivity: "base"});
	const keys = [...new Set([...inputs.keys(), ...outputs.keys()])].sort(collator.compare);

	const read = (name: string) => shared.normalizeNewlines(fs.readFileSync(path.join(dir, name), "utf8"));
	const pairs: LocalSample[] = [];
	const outputOnly: string[] = [];
	for (const key of keys) {
		const inName = inputs.get(key);
		const outName = outputs.get(key);
		if (!inName && outName && fs.statSync(path.join(dir, outName)).size === 0) continue;
		if (!inName && outName) outputOnly.push(outName);
		const index = pairs.length + 1;
		pairs.push({
			read: (withExpected = true) => ({
				index,
				input: inName ? read(inName) : "",
				...(withExpected && outName ? {expectedOutput: read(outName)} : {}),
			}),
		});
	}

	if (outputOnly.length > 1) {
		throw new shared.AppError("input", `These output files have no input file with the same name: ${outputOnly.join(", ")}\n  Folder: ${dir}`);
	}

	return pairs;
}
