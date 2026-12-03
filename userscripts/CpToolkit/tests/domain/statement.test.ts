import {formatMathNumber} from "@domain/statement/numeric-copy";
import {describe, expect, test} from "bun:test";
import {textKindOf, wrapperOf} from "@domain/statement/quote";
import {isPureNumber, splitLimitValue, splitNumbers} from "@domain/statement/tokens";

describe("問題文の字句分割", () => {
	const emphasized = (text: string) => splitNumbers(text).filter((part) => part.emphasized).map((part) => part.text);

	test("桁区切りや小数、指数を1つの数字として扱う", () => {
		expect(emphasized("1 以上 200,000 以下、誤差 1.5e-6")).toEqual(["1", "200,000", "1.5e-6"]);
	});

	test("分割しても元の文章を失わない", () => {
		const text = "N は 3 で、abc123 は単語です";
		expect(splitNumbers(text).map((part) => part.text).join("")).toBe(text);
		expect(emphasized(text)).toEqual(["3"]);
	});

	test("同じ文章で何度呼んでも結果が変わらない", () => {
		expect(emphasized("10 20")).toEqual(emphasized("10 20"));
	});

	test("KaTeX の数字を判定する", () => {
		expect(isPureNumber("1,000")).toBe(true);
		expect(isPureNumber("N")).toBe(false);
	});

	test("制限の値だけを強調する", () => {
		const segments = splitLimitValue("Time Limit: 2 sec / Memory Limit: 1024 MiB", "Time Limit");
		expect(segments?.filter((part) => part.emphasized).map((part) => part.text)).toEqual(["2"]);
		expect(segments?.map((part) => part.text).join("")).toBe("Time Limit: 2 sec / Memory Limit: 1024 MiB");
	});

	test("除外する値と等しい制限は強調しない", () => {
		expect(splitLimitValue("Time Limit: 2 sec", "Time Limit", 2)).toBeNull();
		expect(splitLimitValue("Memory Limit: 1,024 MiB", "Memory Limit", 1024)).toBeNull();
		const segments = splitLimitValue("実行時間制限: 3 sec", "実行時間制限", 2);
		expect(segments?.filter((part) => part.emphasized).map((part) => part.text)).toEqual(["3"]);
	});

	test("値が書かれていなければ null を返す", () => {
		expect(splitLimitValue("実行時間制限について", "実行時間制限")).toBeNull();
	});
});

describe("文字列の囲み方", () => {
	const custom = {before: "<", after: ">"};
	const unused = {before: "?", after: "?"};

	test("数値、1文字、そのほかの文字列に分ける", () => {
		expect(["-12", "2.5", "1e-6"].map(textKindOf)).toEqual(["number", "number", "number"]);
		expect([".", "#", " "].map(textKindOf)).toEqual(["character", "character", "character"]);
		expect(["Yes", "あ", "1 2"].map(textKindOf)).toEqual(["string", "string", "string"]);
	});

	test("種類ごとの指定で囲み、mixed は1桁だけをシングルにする", () => {
		const rules = {
			number: {style: "mixed", custom: unused},
			character: {style: "custom", custom},
			string: {style: "none", custom: unused},
		} as const;
		expect(wrapperOf("7", rules)).toEqual({before: "'", after: "'"});
		expect(wrapperOf("12", rules)).toEqual({before: '"', after: '"'});
		expect(wrapperOf("#", rules)).toEqual(custom);
		expect(wrapperOf("Yes", rules)).toEqual({before: "", after: ""});
	});
});

describe("formatMathNumber", () => {
	test("符号付き32ビット整数の範囲外にだけ指定した接尾辞を付ける", () => {
		expect(formatMathNumber("-2147483648", "math", "n")).toBe("-2147483648");
		expect(formatMathNumber("2147483647", "math", "n")).toBe("2147483647");
		expect(formatMathNumber("-2147483649", "math", "n")).toBe("-2147483649n");
		expect(formatMathNumber("2147483648", "math", "LL")).toBe("2147483648LL");
		expect(formatMathNumber("2147483648", "math", "")).toBe("2147483648");
		expect(formatMathNumber("9223372036854775808", "math", "n")).toBe("9223372036854775808n");
	});

	test("累乗は十進整数へ展開した結果に接尾辞を付ける", () => {
		expect(formatMathNumber("-10^2", "decimal", "n")).toBe("-100");
		expect(formatMathNumber("-10^2", "operator", "n")).toBe("-(10**2)");
		expect(formatMathNumber("10^-6", "decimal", "n")).toBe("0.000001");
		expect(formatMathNumber("10^18", "math", "n")).toBe("10^18");
		expect(formatMathNumber("10^18", "operator", "n")).toBe("10**18");
		expect(formatMathNumber("10^18", "decimal", "n")).toBe("1000000000000000000n");
		expect(formatMathNumber("10^18", "grouped", "LL")).toBe("1_000_000_000_000_000_000LL");
	});

	test("他の底の累乗は既定で元の表記を使い、接尾辞も付けない", () => {
		expect(formatMathNumber("2^12", "decimal", "n")).toBe("2^12");
		expect(formatMathNumber("2^-3", "decimal", "n")).toBe("2^-3");
		expect(formatMathNumber("1.5^2", "decimal", "")).toBe("1.5^2");
		expect(formatMathNumber("2.5^-3", "stdPow", "")).toBe("2.5^-3");
		expect(formatMathNumber("-2^2", "operator", "")).toBe("-2^2");
		expect(formatMathNumber("10^101", "decimal", "")).toBe("10^101");
	});

	test("その他の累乗の形式を、底が10の累乗の形式とは別に適用する", () => {
		expect(formatMathNumber("2^-3", "decimal", "n", "operator")).toBe("2**-3");
		expect(formatMathNumber("-2.5^3", "grouped", "n", "operator")).toBe("-(2.5**3)");
		expect(formatMathNumber("1.5^2", "scientific", "n", "stdPow")).toBe("std::pow(1.5, 2)");
		expect(formatMathNumber("10^5", "decimal", "", "operator")).toBe("100000");
		expect(formatMathNumber("1000000", "grouped", "", "operator")).toBe("1_000_000");
	});

	test("指数表記で桁を丸めず、接尾辞を加えない", () => {
		expect(formatMathNumber("10^19", "scientific", "n")).toBe("1e19");
		expect(formatMathNumber("-10^-6", "scientific", "")).toBe("-1e-6");
		expect(formatMathNumber("9007199254740993", "scientific", "")).toBe("9.007199254740993e15");
		expect(formatMathNumber("0.00125", "scientific", "")).toBe("1.25e-3");
		expect(formatMathNumber("2^10", "scientific", "")).toBe("2^10");
		expect(formatMathNumber("-0", "scientific", "")).toBe("-0e0");
	});

	test("符号を累乗関数の外に置き、元の底と指数を引数にする", () => {
		expect(formatMathNumber("10^19", "pow", "n")).toBe("pow(10, 19)");
		expect(formatMathNumber("-10^2", "mathPow", "")).toBe("-Math.pow(10, 2)");
		expect(formatMathNumber("10^-3", "stdPow", "")).toBe("std::pow(10, -3)");
		expect(formatMathNumber("19", "pow", "n")).toBe("19");
	});
});
