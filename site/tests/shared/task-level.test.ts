import {expect, test} from "bun:test";
import {type LeveledContest, taskLevelOf} from "@cp-tools/shared";

test("問題の色は、種類ごとに決めた記号から、難しさの順に並べる", () => {
	const levels = (kind: LeveledContest, letters: string) => [...letters].map(letter => taskLevelOf(kind, letter)).join(" ");
	expect(levels("ABC", "ABCDEFGH")).toBe("black gray brown green cyan blue yellow orange");
	expect(levels("ARC", "ABCDEFGHI")).toBe("green cyan blue yellow orange red bronze silver gold");
	expect(levels("AGC", "ABCDEF")).toBe("yellow orange red bronze silver gold");
	expect(levels("AWC", "ABCDEFGHIJKLMNO")).toBe("black gray brown green cyan blue yellow orange red bronze silver gold gold gold gold");
});
