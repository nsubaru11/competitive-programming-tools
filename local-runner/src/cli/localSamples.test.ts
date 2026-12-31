import {expect, test} from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {loadLocalSamples} from "./localSamples";

test("空入力でも、期待出力が空の場合と未指定の場合を区別する", () => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "empty-samples-"));
	try {
		for (const name of ["1.in", "1.out", "2.in"]) fs.writeFileSync(path.join(dir, name), "");
		const cases = loadLocalSamples("Main.cpp", dir);
		expect(cases.map(sample => sample.read())).toEqual([
			{index: 1, input: "", expectedOutput: ""},
			{index: 2, input: ""},
		]);
	} finally {
		fs.rmSync(dir, {recursive: true, force: true});
	}
});

test("入力の無い出力ファイルが2つ以上あれば、その名前を示す", () => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "output-only-samples-"));
	try {
		for (const name of ["1.out", "2.out"]) fs.writeFileSync(path.join(dir, name), "1\n");
		expect(() => loadLocalSamples("Main.cpp", dir)).toThrow("1.out, 2.out");
	} finally {
		fs.rmSync(dir, {recursive: true, force: true});
	}
});

test.each([
	{files: ["1.in", "1.txt", "1.out"], duplicated: "1.in, 1.txt", crosscheck: false},
	{files: ["1.in", "1.ans", "1.out"], duplicated: "1.ans, 1.out", crosscheck: true},
])("同じ名前の $duplicated があれば、その名前を示して止める", ({files, duplicated, crosscheck}) => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "duplicated-samples-"));
	try {
		for (const name of files) fs.writeFileSync(path.join(dir, name), "1\n");
		expect(() => loadLocalSamples("Main.cpp", dir)).toThrow(duplicated);
		// 期待する出力を使わない lr crosscheck は、入力の重なりだけで止める
		if (crosscheck) expect(loadLocalSamples("Main.cpp", dir, false)).toHaveLength(1);
		else expect(() => loadLocalSamples("Main.cpp", dir, false)).toThrow(duplicated);
	} finally {
		fs.rmSync(dir, {recursive: true, force: true});
	}
});
