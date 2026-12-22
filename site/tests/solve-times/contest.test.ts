import {expect, test} from "bun:test";
import {contestKind, problemLetter} from "../../apps/solve-times/domain/contest";

test("対象のコンテストだけに、種類を付ける", () => {
	expect(["abc001", "arc210", "agc073", "awc0227"].map(contestKind)).toEqual(["ABC", "ARC", "AGC", "AWC"]);
	expect(["adt_easy_20250101_1", "ahc050", "abc", "abc300a", "typical90", "abcd001"].map(contestKind)).toEqual([null, null, null, null, null, null]);
});

test("問題の ID から、コンテストでの記号を求める", () => {
	expect(problemLetter("abc300_a")).toBe("A");
	expect(problemLetter("awc0100_o")).toBe("O");
	expect(problemLetter("abc233_h")).toBe("H");
	// 初期の回は、番号が付いている
	expect(problemLetter("abc001_1")).toBe("A");
	expect(problemLetter("arc002_4")).toBe("D");
});

test("ABC と問題を共有していた頃の ARC は、C から始まる記号にする", () => {
	expect(problemLetter("arc057_a")).toBe("A");
	expect(problemLetter("arc058_a")).toBe("C");
	expect(problemLetter("arc103_d")).toBe("F");
	expect(problemLetter("arc104_a")).toBe("A");
});
