import {expect, test} from "bun:test";
import {outputPath} from "../../generator/output-path";

test("URL のパスを、出力したファイルの場所に直す", () => {
	expect(outputPath("/tools/", "/tools/")).toBe("index.html");
	expect(outputPath("/tools/%E6%97%A5%E6%9C%AC%20%E8%AA%9E/", "/tools/")).toBe("日本 語/index.html");
	expect(outputPath("/tools/assets/a.png", "/tools/")).toBe("assets/a.png");
	expect(outputPath("/tools/%/", "/tools/")).toBeNull();
});
