import {afterEach, beforeEach, describe, expect, test} from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {copyLibrarySources, resolveLibrarySource} from "./folder";

let dir: string;

beforeEach(() => {
	dir = fs.mkdtempSync(path.join(os.tmpdir(), "local-library-"));
});

afterEach(() => {
	fs.rmSync(dir, {recursive: true, force: true});
});

describe("resolveLibrarySource", () => {
	test("フォルダの名前によらず、指定したフォルダをそのまま返す", () => {
		const library = path.join(dir, "any-name");
		fs.mkdirSync(path.join(library, "nested"), {recursive: true});
		fs.writeFileSync(path.join(library, "nested", "Tool.java"), "package mylib; public final class Tool {}");
		expect(resolveLibrarySource(library)).toBe(library);
		expect(resolveLibrarySource(dir)).toBe(dir);
	});

	test("無いフォルダと、.java が無いフォルダはエラーにする", () => {
		expect(() => resolveLibrarySource(path.join(dir, "missing"))).toThrow("The folder was not found");
		fs.mkdirSync(path.join(dir, ".git"));
		fs.writeFileSync(path.join(dir, ".git", "Hidden.java"), "");
		fs.writeFileSync(path.join(dir, "notes.txt"), "");
		expect(() => resolveLibrarySource(dir)).toThrow("No .java files were found");
	});
});

describe("copyLibrarySources", () => {
	test(".java だけを、フォルダの構成と内容を保って写す", async () => {
		const source = path.join(dir, "source");
		const target = path.join(dir, "target");
		fs.mkdirSync(path.join(source, "nested", "deep"), {recursive: true});
		fs.mkdirSync(path.join(source, ".git"));
		fs.writeFileSync(path.join(source, "Top.java"), "class Top {}");
		fs.writeFileSync(path.join(source, "nested", "deep", "Tool.java"), "class Tool {}");
		fs.writeFileSync(path.join(source, "nested", "notes.txt"), "");
		fs.writeFileSync(path.join(source, ".git", "Hidden.java"), "");
		await copyLibrarySources(source, target);
		const files = fs.readdirSync(target, {recursive: true, withFileTypes: true}).filter(entry => entry.isFile()).map(({name}) => name);
		expect(files.sort()).toEqual(["Tool.java", "Top.java"]);
		expect(fs.readFileSync(path.join(target, "nested", "deep", "Tool.java"), "utf8")).toBe("class Tool {}");
	});

	test("写せなければエラーにする", async () => {
		await expect(copyLibrarySources(path.join(dir, "missing"), path.join(dir, "target"))).rejects.toThrow();
	});
});
