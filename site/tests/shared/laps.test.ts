import {expect, test} from "bun:test";
import {formatElapsed, lapTimes} from "@cp-tools/shared";

test("直前に解いた問題からの時間を、解いた順に数える", () => {
	// B、A、D の順に解き、C は解いていない
	expect(lapTimes([300, 120, null, 1000])).toEqual([180, 120, null, 700]);
	expect(lapTimes([60, 60])).toEqual([60, 0]);
	expect(lapTimes([null, null])).toEqual([null, null]);
	expect(lapTimes([])).toEqual([]);
});

test("時間を、分と2桁の秒で書く", () => {
	expect(formatElapsed(0)).toBe("0:00");
	expect(formatElapsed(653)).toBe("10:53");
	expect(formatElapsed(6005)).toBe("100:05");
});
