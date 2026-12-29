import fs from "node:fs";
import path from "node:path";
import {AppError, errorMessage} from "@cp-tools/shared";

// 配布物の zip の中身を、導入先のフォルダへ入れ替える。
// 途中で失敗しても壊れた状態を残さないよう、隣のフォルダへ全部を展開してから1つずつ置き換え、失敗したら元に戻す。

const STAGING_DIRECTORY = ".local-runner-update";
const OLD_SUFFIX = ".old";

/**
 * zip を staging へ展開し、最上位のフォルダと、その中のファイルの相対パスを返す。zip は最上位にフォルダを1つだけ持つ。その名前は問わない。
 * 展開は staging の外へ書き出さない。`..` などで外を指すパスは staging の直下に来るので、最上位の検査で見つかる。
 */
async function extractPackage(archive: Uint8Array, staging: string): Promise<{folder: string; files: string[]}> {
	fs.mkdirSync(staging, {recursive: true});
	try {
		await new Bun.Archive(archive, {format: "zip"}).extract(staging);
	} catch (error) {
		throw new AppError("external", `Could not extract the package: ${errorMessage(error)}`, {cause: error});
	}
	const [top, ...others] = fs.readdirSync(staging, {withFileTypes: true});
	if (!top?.isDirectory() || others.length > 0) throw new AppError("external", "The package must have exactly one top folder.");
	const folder = path.join(staging, top.name);
	const files = fs.readdirSync(folder, {recursive: true, withFileTypes: true})
		.filter(entry => entry.isFile())
		.map(entry => path.relative(folder, path.join(entry.parentPath, entry.name)));
	if (files.length === 0) throw new AppError("external", "The package is empty.");
	return {folder, files};
}

/** 前回の入れ替えで消せなかったファイル。実行中の実行ファイルは Windows では消せないので、次の起動で消す。 */
export function removeStaleFile(file: string): void {
	try {
		fs.rmSync(`${file}${OLD_SUFFIX}`, {force: true});
	} catch {
		// まだ使われているなら、次の機会に消す
	}
}

/** folder のファイルを導入先へ入れ替える。実行中の実行ファイルは上書きできない OS があるので、名前を変えてから新しいものを置く。 */
function replaceFiles(folder: string, files: readonly string[], installRoot: string): void {
	const replaced: Array<{target: string; backup: string | null}> = [];
	let replacing = "";
	try {
		for (const file of files) {
			const target = path.join(installRoot, file);
			replacing = target;
			fs.mkdirSync(path.dirname(target), {recursive: true});
			let backup: string | null = null;
			if (fs.existsSync(target)) {
				backup = `${target}${OLD_SUFFIX}`;
				fs.rmSync(backup, {force: true});
				fs.renameSync(target, backup);
			}
			replaced.push({target, backup});
			fs.renameSync(path.join(folder, file), target);
		}
	} catch (error) {
		for (const {target, backup} of replaced.reverse()) {
			fs.rmSync(target, {force: true});
			if (backup !== null) fs.renameSync(backup, target);
		}
		throw new AppError("environment", `Could not replace ${replacing}: ${errorMessage(error)}\n  The previous version was restored.`, {
			hint: "Close the programs that use it, and run lr update again.",
			cause: error,
		});
	}
	for (const {target} of replaced) removeStaleFile(target);
}

/**
 * 配布物の zip を導入先へ入れ替える。導入先にあってパッケージに無いファイル（設定ファイルなど）には触れない。
 * 全部を展開して確かめてから、入れ替える直前に beforeInstall を呼ぶ。そこまでに失敗すれば、導入先は変わらない。
 */
export async function installPackage(archive: Uint8Array, installRoot: string, beforeInstall: (fileCount: number) => Promise<void>): Promise<void> {
	const staging = path.join(installRoot, STAGING_DIRECTORY);
	fs.rmSync(staging, {recursive: true, force: true});
	try {
		const {folder, files} = await extractPackage(archive, staging);
		await beforeInstall(files.length);
		replaceFiles(folder, files, installRoot);
	} finally {
		fs.rmSync(staging, {recursive: true, force: true});
	}
}
