import {mkdir, rename, rm, writeFile} from "node:fs/promises";
import {dirname} from "node:path";

/**
 * 内容を一時ファイルに書いてから、出力先と置き換える。
 * 出力先を直接上書きすると、Windows では切り詰めに失敗して、前の内容の末尾が残ることがある。
 */
export async function replaceFile(path: string, content: string): Promise<void> {
	await mkdir(dirname(path), {recursive: true});
	const temporary = `${path}.${process.pid}.tmp`;
	try {
		await writeFile(temporary, content, "utf8");
		await rename(temporary, path);
	} finally {
		await rm(temporary, {force: true});
	}
}
