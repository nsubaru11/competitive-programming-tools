import {describe, expect, test} from "bun:test";
import {SavedCodes} from "@features/easy-test/saved-code";
import {MemoryStore} from "../support/fakes";

const ATCODER = "https://atcoder.jp/contests/abc430/tasks/abc430_";
const AOJ = "https://onlinejudge.u-aizu.ac.jp/problems/";

describe("SavedCodes", () => {
	test("古いものから上限を超えた分を捨てる", () => {
		const codes = new SavedCodes(new MemoryStore(), 2);
		for (const task of ["a", "b", "a", "c"]) codes.save(ATCODER + task, task);
		expect(codes.find(`${ATCODER}a`)).toBe("a");
		expect(codes.find(`${ATCODER}b`)).toBeNull();
		expect(codes.find(`${ATCODER}c`)).toBe("c");
	});

	for (const limit of [0, 1]) {
		test(`上限が${limit}件のサイトで保存しても、ほかのサイトのコードは残す`, () => {
			const state = new MemoryStore();
			const atcoder = new SavedCodes(state, 10);
			for (const task of ["a", "b"]) atcoder.save(ATCODER + task, task);
			const aoj = new SavedCodes(state, limit);
			for (const task of ["0000", "0001"]) aoj.save(AOJ + task, task);
			expect(atcoder.find(`${ATCODER}a`)).toBe("a");
			expect(atcoder.find(`${ATCODER}b`)).toBe("b");
			expect(aoj.find(`${AOJ}0000`)).toBeNull();
			expect(aoj.find(`${AOJ}0001`)).toBe(limit === 0 ? null : "0001");
		});
	}

	test("上限を0件にして保存すると、そのサイトのコードだけを消す", () => {
		const state = new MemoryStore();
		new SavedCodes(state, 10).save(`${ATCODER}a`, "a");
		new SavedCodes(state, 10).save(`${AOJ}0000`, "0000");
		const codes = new SavedCodes(state, 0);
		codes.save(`${ATCODER}b`, "b");
		expect(codes.find(`${ATCODER}a`)).toBeNull();
		expect(codes.find(`${AOJ}0000`)).toBe("0000");
	});
});
