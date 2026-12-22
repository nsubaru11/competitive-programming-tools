import {expect, test} from "bun:test";
import {KINDS, type Kind} from "../../apps/solve-times/domain/contest";
import type {ContestRecord, UserRecords} from "../../apps/solve-times/domain/record";
import {isUserId} from "../../apps/solve-times/domain/user-id";
import {dateOf, letterName, monthLabel, monthOf} from "../../apps/solve-times/ui/format";
import {levelOf} from "../../apps/solve-times/ui/level";
import {checkText, failureText, readingText, resultText} from "../../apps/solve-times/ui/messages";
import {timeScale} from "../../apps/solve-times/ui/scale";

const at = (text: string): number => Date.parse(`${text}+09:00`) / 1000;

test("問題の色は、種類ごとに決めた記号から、難しさの順に並べる", () => {
	const levels = (kind: Kind, letters: string) => [...letters].map(letter => levelOf(kind, letter)).join(" ");
	expect(levels("ABC", "ABCDEFGH")).toBe("black gray brown green cyan blue yellow orange");
	expect(levels("ARC", "ABCDEFGHI")).toBe("green cyan blue yellow orange red bronze silver gold");
	expect(levels("AGC", "ABCDEF")).toBe("yellow orange red bronze silver gold");
	expect(levels("AWC", "ABCDEFGHIJKLMNO")).toBe("black gray brown green cyan blue yellow orange red bronze silver gold gold gold gold");
});

test("日付は日本時間で書く", () => {
	const midnight = at("2026-12-23T00:00");
	expect([dateOf(midnight), dateOf(midnight - 1)]).toEqual(["2026-12-23", "2026-12-22"]);
	expect([monthOf(at("2019-09-30T23:59")), monthLabel(at("2019-09-30T23:59"))]).toEqual(["2019年9月", "2019/09"]);
});

test("ABC の8問目だけ、2通りの名前を並べて書く", () => {
	expect(KINDS.map(kind => letterName(kind, "H"))).toEqual(["H/Ex", "H", "H", "H"]);
	expect(letterName("ABC", "G")).toBe("G");
});

test("縦軸は、最も長い時間が収まる切りのよい範囲にする", () => {
	const {max, ticks} = timeScale([60, 200, 430]);
	expect(max).toBe(480);
	expect(ticks.map(({value, label}) => [value, label])).toEqual([[0, "0分"], [120, "2分"], [240, "4分"], [360, "6分"], [480, "8分"]]);
	expect(timeScale([16, 32]).ticks.map(({label}) => label)).toEqual(["0:00", "0:10", "0:20", "0:30", "0:40"]);
	// どの時間も0秒のとき
	expect(timeScale([0]).max).toBe(10);
});

test("10回以上あるときは、飛び抜けて長い時間を範囲の外に出す", () => {
	const usual = Array.from({length: 19}, () => 100);
	expect(timeScale([...usual, 3000]).max).toBe(240);
	// 普段の範囲を少し超えるだけなら、収める
	expect(timeScale([...usual, 240]).max).toBe(240);
	expect(timeScale([100, 100, 3000]).max).toBeGreaterThanOrEqual(3000);
});

const record = (id: string, start: number, solved: boolean): ContestRecord => ({id, start, end: start + 6000, rated: true, solves: solved ? [{letter: "A", elapsed: 60, wrong: 0}] : []});
const now = at("2026-12-23T12:00");
const user = (...records: readonly ContestRecord[]): UserRecords => ({user: "someone", fetchedAt: now, readUntil: now, records});

test("読み終えたら、種類ごとの回数と期間を伝える", () => {
	const data = user(record("abc300", at("2023-04-29T21:00"), true), record("arc160", at("2023-05-14T21:00"), true), record("abc301", at("2023-05-13T21:00"), false), record("abc302", at("2023-05-20T21:00"), true));
	expect(resultText(data)).toBe("someone さん：ABC 2回、ARC 1回（2023-04-29〜2023-05-20）");
	expect(checkText(data)).toBe("someone さん：ABC 2回、ARC 1回（2023-04-29〜2023-05-20） 新しい回を確かめています…");
	expect(readingText(at("2023-05-20T21:00"))).toBe("2023年5月の提出まで読みました…");
});

test("終わったばかりで AC が無い回は、反映を待っている可能性を伝える", () => {
	const solved = record("abc300", at("2023-04-29T21:00"), true);
	expect(resultText(user(solved, record("abc437", now - 3 * 60 * 60, false)))).toEndWith("ABC437 の提出は、まだ反映されていない可能性があります。");
	expect(resultText(user(solved, record("abc437", now - 30 * 60 * 60, false)))).toEndWith("（2023-04-29〜2023-04-29）");
});

test("記録が無いときは、理由に合わせて案内する", () => {
	expect(resultText(user())).toContain("ID を確かめてください");
	expect(resultText(user(record("abc300", at("2023-04-29T21:00"), false)))).toContain("ID を変えた直後は");
});

test("読めなかったときは、保存した記録があるときだけ、それを表示していることを伝える", () => {
	const error = new Error("Failed to fetch");
	expect(failureText(error, true)).toBe("AtCoder Problems から読めませんでした。保存してある記録を表示しています。時間を置いて、もう一度お試しください。（Failed to fetch）");
	expect(failureText(error, false)).not.toContain("保存してある記録");
});

test("AtCoder の ID に使えない文字を見分ける", () => {
	expect(["someone", "a_1", "A9"].map(isUserId)).toEqual([true, true, true]);
	expect(["", "a-b", "a b", "利用者", "../x"].map(isUserId)).toEqual([false, false, false, false, false]);
});
