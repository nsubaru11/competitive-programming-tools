import {afterEach, beforeEach, describe, expect, test} from "bun:test";
import {PollReservation} from "@application/polling/poll-reservation";
import {replaceLocks, stubLocks} from "../support/locks";

const always = () => true;

describe("PollReservation", () => {
	let restoreLocks: () => void;

	beforeEach(() => {
		localStorage.clear();
		restoreLocks = stubLocks();
	});

	afterEach(() => restoreLocks());

	const claimAt = (tab: PollReservation, now: number, canStart = always) => tab.claim(() => now, 1000, canStart);

	test("同時に確認を始めた2つのタブのうち、1つだけが予約する", async () => {
		const results = await Promise.all([claimAt(new PollReservation("test"), 10_000), claimAt(new PollReservation("test"), 10_000)]);
		expect(results).toEqual([true, false]);
	});

	test("間隔が空くと、予約したタブが閉じていても別のタブが引き継ぐ", async () => {
		expect(await claimAt(new PollReservation("test"), 10_000)).toBe(true);
		const other = new PollReservation("test");
		expect(await claimAt(other, 10_999)).toBe(false);
		expect(await claimAt(other, 11_000)).toBe(true);
	});

	test("ロックを待つ間に確認が要らなくなったら予約しない", async () => {
		expect(await claimAt(new PollReservation("test"), 10_000, () => false)).toBe(false);
		expect(await claimAt(new PollReservation("test"), 10_000)).toBe(true);
	});

	test("次の確認を遅らせ、早めることはしない", async () => {
		const tab = new PollReservation("test");
		await claimAt(tab, 10_000);
		tab.postpone(13_000);
		tab.postpone(12_000);
		expect(new PollReservation("test").isDue(12_999)).toBe(false);
		expect(new PollReservation("test").isDue(13_000)).toBe(true);
	});

	test("機能ごとに分けて予約する", async () => {
		expect(await claimAt(new PollReservation("test"), 10_000)).toBe(true);
		expect(await claimAt(new PollReservation("other"), 10_000)).toBe(true);
	});

	test("Web Locks が無くても間隔を守る", async () => {
		restoreLocks();
		restoreLocks = replaceLocks(undefined);
		expect(await claimAt(new PollReservation("test"), 10_000)).toBe(true);
		expect(await claimAt(new PollReservation("test"), 10_500)).toBe(false);
	});
});
