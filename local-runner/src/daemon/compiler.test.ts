import {afterAll, describe, expect, test} from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// 利用者の設定を読まないよう、テスト用の設定ファイルを使う。
await import("../testSettings");
const {findCompiledProgram, hasCompiledProgram} = await import("./compiler");

const root = fs.mkdtempSync(path.join(os.tmpdir(), "java-programs-"));
const programId = `1a2b-${"0".repeat(32)}`;

afterAll(() => {
	fs.rmSync(root, {recursive: true, force: true});
});

describe("hasCompiledProgram", () => {
	test("コンパイル済みのクラスが残っているときだけ true を返す", () => {
		expect(hasCompiledProgram(programId, root)).toBe(false);
		fs.mkdirSync(path.join(root, programId, "classes"), {recursive: true});
		fs.writeFileSync(path.join(root, programId, "Main.java"), "class Main {}");
		// ソースだけ残って、クラスが無い（追い出しの途中など）
		expect(hasCompiledProgram(programId, root)).toBe(false);
		fs.writeFileSync(path.join(root, programId, "classes", "Main.class"), "");
		expect(hasCompiledProgram(programId, root)).toBe(true);
		// 追い出しでフォルダごと消えたら false
		fs.rmSync(path.join(root, programId), {recursive: true, force: true});
		expect(hasCompiledProgram(programId, root)).toBe(false);
	});

	test("programId の形でない値は、フォルダを見ずに false を返す", () => {
		expect(hasCompiledProgram("../outside", root)).toBe(false);
	});
});

describe("findCompiledProgram", () => {
	const source = "class Main {}";
	const createProgram = (marker: string | null) => {
		const dir = fs.mkdtempSync(path.join(root, "program-"));
		fs.mkdirSync(path.join(dir, "classes"));
		fs.writeFileSync(path.join(dir, "Main.java"), source);
		fs.writeFileSync(path.join(dir, "classes", "Main.class"), "");
		if (marker !== null) fs.writeFileSync(path.join(dir, ".isolation"), marker);
		return dir;
	};

	test("最後まで終わったコンパイルの結果を、隔離の要否とあわせて返す", () => {
		expect(findCompiledProgram(createProgram("0"), source)).toEqual({requiresIsolatedProcess: false});
		expect(findCompiledProgram(createProgram("1"), source)).toEqual({requiresIsolatedProcess: true});
	});

	test("途中で止まり、クラスの一部だけが残ったフォルダは使わない", () => {
		expect(findCompiledProgram(createProgram(null), source)).toBeNull();
	});

	test("ソースが違うフォルダと、無いフォルダは使わない", () => {
		expect(findCompiledProgram(createProgram("0"), "class Main { int x; }")).toBeNull();
		expect(findCompiledProgram(path.join(root, "missing"), source)).toBeNull();
	});
});
