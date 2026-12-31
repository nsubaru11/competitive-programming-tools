import {expect, spyOn, test} from "bun:test";
import fs from "node:fs";
import path from "node:path";
import {TEST_SETTINGS_FILE} from "../../testSettings";
import * as source from "./source";
import {TomainCommand} from "./TomainCommand";

/** 変換を代役にして tomain を動かす。 */
async function tomain(sourceFile: string, ...args: string[]): Promise<number> {
	using _log = spyOn(console, "log").mockImplementation(() => {});
	using _transform = spyOn(source, "transformSource").mockResolvedValue({
		resolvedSourcePath: sourceFile, transformed: "submission\n", language: {runtimeFileName: "Main.java"},
	} as source.PreparedSource);
	return await new TomainCommand().execute([sourceFile, ...args]);
}

function solution(folder: string, name: string): string {
	const file = path.join(path.dirname(TEST_SETTINGS_FILE), folder, name);
	fs.mkdirSync(path.dirname(file), {recursive: true});
	fs.writeFileSync(file, "solution\n");
	return file;
}

test("書き出し先が元の解答と同じなら、-f を付けても書き換えずに止める", async () => {
	const file = solution("tomain-same", "Main.java");
	await expect(tomain(file, "-f")).rejects.toThrow("source file itself");
	await expect(tomain(file, file, "-f")).rejects.toThrow("source file itself");
	expect(fs.readFileSync(file, "utf8")).toBe("solution\n");
});

test.skipIf(process.platform !== "win32")("Windows では、大文字と小文字だけが違う書き出し先も同じファイルとみなす", async () => {
	const file = solution("tomain-case", "main.java");
	await expect(tomain(file, "-f")).rejects.toThrow("source file itself");
	expect(fs.readFileSync(file, "utf8")).toBe("solution\n");
});

test("別のファイルへは書き出し、既にあるファイルは -f のときだけ上書きする", async () => {
	const file = solution("tomain-other", "A.java");
	const main = path.join(path.dirname(file), "Main.java");
	expect(await tomain(file)).toBe(0);
	expect(fs.readFileSync(main, "utf8")).toBe("submission\n");
	fs.writeFileSync(main, "old\n");
	await expect(tomain(file)).rejects.toThrow("already exists");
	expect(await tomain(file, "-f")).toBe(0);
	expect(fs.readFileSync(main, "utf8")).toBe("submission\n");
	expect(fs.readFileSync(file, "utf8")).toBe("solution\n");
});
