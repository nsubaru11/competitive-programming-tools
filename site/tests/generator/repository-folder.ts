import {afterAll} from "bun:test";
import {mkdtempSync, rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";

/** 1×1 の PNG。 */
export const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

/** 仮のリポジトリを作り、ルートの場所を返す。テストのファイルが終わったら消す。 */
export async function createRepository(files: Readonly<Record<string, string | Buffer>>): Promise<string> {
	const root = mkdtempSync(join(tmpdir(), "cp-tools-site-"));
	afterAll(() => rmSync(root, {recursive: true, force: true}));
	await Promise.all(Object.entries(files).map(([path, content]) => Bun.write(join(root, path), content)));
	return root;
}
