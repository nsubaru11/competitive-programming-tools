import {expect, test} from "bun:test";
import {createAnchorNamer, headingAnchor} from "@cp-tools/shared";

test("見出しから、GitHub と同じアンカーの名前を作る", () => {
	expect(headingAnchor("6. 外部との通信")).toBe("6-外部との通信");
	expect(headingAnchor("AOJ と Library Checker")).toBe("aoj-と-library-checker");
	expect(headingAnchor("P-13: `main` は公開中の状態だけにする（例外あり）")).toBe("p-13-main-は公開中の状態だけにする例外あり");
	expect(headingAnchor("gen.json - snake_case")).toBe("genjson---snake_case");
});

test("同じ名前には番号を足し、番号を足した名前とも重ねない", () => {
	const nameOf = createAnchorNamer();
	expect(["A", "A-1", "A", "A", "B"].map(nameOf)).toEqual(["a", "a-1", "a-2", "a-3", "b"]);
});
