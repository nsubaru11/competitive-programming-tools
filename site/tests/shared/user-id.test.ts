import {expect, test} from "bun:test";
import {isUserId} from "@cp-tools/shared/site";

test("AtCoder の ID に使えない文字を見分ける", () => {
	expect(["someone", "a_1", "A9"].map(isUserId)).toEqual([true, true, true]);
	expect(["", "a-b", "a b", "利用者", "../x"].map(isUserId)).toEqual([false, false, false, false, false]);
});
