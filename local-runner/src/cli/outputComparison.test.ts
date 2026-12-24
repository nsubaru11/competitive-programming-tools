import {describe, expect, test} from "bun:test";
import {compareOutputs} from "./outputComparison";

function matches(expected: string, actual: string, allowableError = 1e-6): boolean {
	return compareOutputs(expected, actual, allowableError).every(line => line.matches);
}

describe("compareOutputs", () => {
	test("行末の空白と末尾の空行の違いだけを無視する", () => {
		expect(matches("1 2\n3\n", "1 2 \r\n3\r\n\r\n")).toBe(true);
		expect(matches("", "\n")).toBe(true);
		for (const actual of ["1 2 3\n", "1  2\n3\n", " 1 2\n3\n", "1 2\n\n3\n", "1 2\n", "1 2\n3\n4\n"]) expect(matches("1 2\n3\n", actual)).toBe(false);
	});

	test("小数は、桁数が違っても許容誤差まで一致とみなす", () => {
		expect(matches("0.500000000\n", "0.5\n")).toBe(true);
		expect(matches("Yes 3.3333333333\n", "Yes 3.3333333334\n")).toBe(true);
		expect(matches("1000000.0\n", "1000000.9\n")).toBe(true);
		expect(matches("0.5\n", "0.50001\n")).toBe(false);
		expect(matches("0.5\n", "0.5001\n", 1e-3)).toBe(true);
	});

	test("整数、文字列、指数表記は、そのままの文字で比べる", () => {
		expect(matches("1000000000\n", "1000000001\n")).toBe(false);
		expect(matches("0.00001\n", "1e-5\n")).toBe(false);
		expect(matches("0.5a\n", "0.50a\n")).toBe(false);
	});

	test("許容誤差が 0 なら、小数の桁数の違いも一致とみなさない", () => {
		expect(matches("0.500\n", "0.5\n", 0)).toBe(false);
		expect(matches("0.500\n", "0.500\n", 0)).toBe(true);
	});

	test("行ごとの一致を、無い行も含めて返す", () => {
		expect(compareOutputs("1.0\n2\n", "1.00\n3\n4\n", 1e-6)).toEqual([
			{expected: "1.0", actual: "1.00", matches: true},
			{expected: "2", actual: "3", matches: false},
			{expected: undefined, actual: "4", matches: false},
		]);
	});
});
