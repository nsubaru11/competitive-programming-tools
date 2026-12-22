import {expect, test} from "bun:test";
import {headingAnchor} from "@cp-tools/shared";

test("見出しから、GitHub と同じアンカーの名前を作る", () => {
	expect(headingAnchor("6. 外部との通信")).toBe("6-外部との通信");
	expect(headingAnchor("AOJ と Library Checker")).toBe("aoj-と-library-checker");
	expect(headingAnchor("P-13: `main` は公開中の状態だけにする（例外あり）")).toBe("p-13-main-は公開中の状態だけにする例外あり");
	expect(headingAnchor("gen.json - snake_case")).toBe("genjson---snake_case");
});
