import {expect, test} from "bun:test";
import {AppError} from "@cp-tools/shared";
import {KINDS} from "../../apps/solve-times/domain/contest";
import type {ContestRecord, UserRecords} from "../../apps/solve-times/domain/record";
import {isUserId} from "../../apps/solve-times/domain/user-id";
import {DISCONNECTED} from "../../apps/solve-times/load-user";
import {dateOf, letterName, monthLabel, monthOf} from "../../apps/solve-times/ui/format";
import {checkText, failureText, readingText, resultText} from "../../apps/solve-times/ui/messages";
import {timeScale} from "../../apps/solve-times/ui/scale";

const at = (text: string): number => Date.parse(`${text}+09:00`) / 1000;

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
	expect(resultText(data)).toBe("someone さん（2023-04-29〜2023-05-20）：ABC 2回、ARC 1回");
	expect(checkText(data)).toBe("someone さん（2023-04-29〜2023-05-20）：ABC 2回、ARC 1回 新しい回を確かめています…");
	expect(readingText(at("2023-05-20T21:00"))).toBe("2023年5月の提出まで読みました…");
});

test("終わったばかりで AC が無い回は、反映を待っている可能性を伝える", () => {
	const solved = record("abc300", at("2023-04-29T21:00"), true);
	expect(resultText(user(solved, record("abc437", now - 3 * 60 * 60, false)))).toEndWith("ABC437 の提出は、まだ反映されていない可能性があります。");
	expect(resultText(user(solved, record("abc437", now - 30 * 60 * 60, false)))).toEndWith("：ABC 1回");
});

test("記録が無いときは、理由に合わせて案内する", () => {
	expect(resultText(user())).toContain("ID を確かめてください");
	expect(resultText(user(record("abc300", at("2023-04-29T21:00"), false)))).toContain("ID を変えた直後は");
});

test("読めなかったときは、原因ごとに次にすることを伝える", () => {
	const disconnected = new AppError("external", "Failed to fetch", {code: DISCONNECTED, retryable: true});
	expect(failureText(disconnected, false)).toBe("AtCoder Problems に接続できませんでした。ネットワークを確かめて、もう一度お試しください。（Failed to fetch）");
	const busy = new AppError("external", "HTTP 503", {retryable: true});
	expect(failureText(busy, false)).toBe("AtCoder Problems が混み合っているか、障害が起きています。時間を置いて、もう一度お試しください。（HTTP 503）");
	for (const error of [new AppError("external", "HTTP 404"), new TypeError("HTTP 404")]) {
		expect(failureText(error, false)).toBe("記録を読めませんでした。ページを再読み込みしても続くときは、GitHub の Issue で知らせてください。（HTTP 404）");
	}
});

test("読めなかったときに保存した記録があれば、それを表示していることも伝える", () => {
	expect(failureText(new Error("HTTP 404"), true)).toStartWith("記録を読めませんでした。保存してある記録を表示しています。ページを");
});

test("AtCoder の ID に使えない文字を見分ける", () => {
	expect(["someone", "a_1", "A9"].map(isUserId)).toEqual([true, true, true]);
	expect(["", "a-b", "a b", "利用者", "../x"].map(isUserId)).toEqual([false, false, false, false, false]);
});
