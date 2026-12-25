import {describe, expect, test} from "bun:test";
import fs from "node:fs";
import {AppError, errorDetails, errorKind, errorLevel, errorMessage, errorText, fromErrorInfo, toErrorInfo} from "@cp-tools/shared";

/** 処理が投げた値。何も投げなければ undefined。 */
function thrownBy(run: () => unknown): unknown {
	try {
		run();
	} catch (error) {
		return error;
	}
	return undefined;
}

describe("AppError", () => {
	test("次にすることは文と分けて持ち、見せるときに次の行へ続ける", () => {
		const error = new AppError("input", "Not found: a.txt", {hint: "Check the name."});
		expect(error.message).toBe("Not found: a.txt");
		expect(errorText(error)).toBe("Not found: a.txt\n  Check the name.");
		expect(errorText(new AppError("input", "Not found: a.txt"))).toBe("Not found: a.txt");
	});

	test("種類から記録の重大度が決まり、想定していない例外は不具合とみなす", () => {
		expect(errorLevel(new AppError("usage", "x"))).toBe("info");
		expect(errorLevel(new AppError("input", "x"))).toBe("info");
		expect(errorLevel(new AppError("environment", "x"))).toBe("warn");
		expect(errorLevel(new AppError("external", "x"))).toBe("warn");
		expect(errorLevel(new TypeError("x"))).toBe("error");
		expect(errorKind("text")).toBe("internal");
	});

	test("OS が返した失敗は、不具合ではなく環境の問題とみなす", () => {
		expect(errorKind(thrownBy(() => fs.readFileSync("/no/such/file")))).toBe("environment");
	});

	test("JSON で渡しても、種類、次にすること、code が残り、元の例外は渡さない", () => {
		const error = new AppError("external", "Offline", {hint: "Try again later.", code: "OFFLINE", retryable: true, cause: new Error("secret")});
		const sent = JSON.stringify(toErrorInfo(error));
		expect(sent).not.toContain("secret");
		expect(fromErrorInfo(JSON.parse(sent))).toMatchObject({kind: "external", message: "Offline", hint: "Try again later.", code: "OFFLINE", retryable: true});
		expect(toErrorInfo(new TypeError("x"))).toEqual({kind: "internal", message: "x", retryable: false});
		expect(toErrorInfo({token: "secret"})).toEqual({kind: "internal", message: "Unknown error.", retryable: false});
	});

	test("形の違う値は、例外に戻さない", () => {
		for (const value of [undefined, null, "x", {}, {kind: "other", message: "x"}, {kind: "toString", message: "x"}, {kind: "input"}]) {
			expect(fromErrorInfo(value)).toBeNull();
		}
	});

	test("継承した型の名前が詳細に残る", () => {
		class SampleError extends AppError {
		}

		expect(new SampleError("input", "x").name).toBe("SampleError");
	});
});

describe("errorMessage と errorDetails", () => {
	test("Error は文を、ほかの値は文字列にしたものを返す", () => {
		expect(errorMessage(new TypeError("bad"))).toBe("bad");
		expect(errorMessage("text")).toBe("text");
		expect(errorMessage(undefined)).toBe("undefined");
	});

	test("詳細には、スタックと元の例外が入る", () => {
		const details = errorDetails(new Error("outer", {cause: new TypeError("inner")}));
		expect(details).toContain("outer");
		expect(details).toContain("errors.test.ts");
		expect(details).toMatch(/^Caused by: .*inner/m);
	});

	test("cause が循環していても止まる", () => {
		const error = new Error("loop");
		error.cause = error;
		expect(errorDetails(error).split("Caused by:")).toHaveLength(5);
	});
});
