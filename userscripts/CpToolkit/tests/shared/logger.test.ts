import {describe, expect, test} from "bun:test";
import {errorDetails, errorMessage, type LogLevel, Logger, type LogRecord} from "@cp-tools/shared";

function collect(minLevel: LogLevel): {minLevel: LogLevel; records: LogRecord[]; write(record: LogRecord): void} {
	const records: LogRecord[] = [];
	return {minLevel, records, write: record => void records.push(record)};
}

describe("Logger", () => {
	test("出力先ごとに、下限以上の重大度だけを渡す", () => {
		const all = collect("debug");
		const warnings = collect("warn");
		const logger = new Logger([all, warnings]);
		logger.debug("d");
		logger.info("i");
		logger.warn("w");
		logger.error("e");
		logger.fatal("f");
		expect(all.records.map(({level}) => level)).toEqual(["debug", "info", "warn", "error", "fatal"]);
		expect(warnings.records.map(({message}) => message)).toEqual(["w", "e", "f"]);
	});

	test("例外は文にせず、そのまま渡す", () => {
		const handler = collect("debug");
		const error = new Error("boom");
		new Logger([handler]).error("failed", error);
		expect(handler.records[0]).toMatchObject({message: "failed"});
		expect(handler.records[0]!.error).toBe(error);
	});

	test("出力先は後から足せて、無ければ何もしない", () => {
		const logger = new Logger();
		logger.error("lost");
		const handler = collect("debug");
		logger.addHandler(handler);
		logger.info("kept");
		expect(handler.records.map(({message}) => message)).toEqual(["kept"]);
	});
});

describe("例外の文と詳細", () => {
	test("Error は文を、ほかの値は文字列にしたものを返す", () => {
		expect(errorMessage(new TypeError("bad"))).toBe("bad");
		expect(errorMessage("text")).toBe("text");
		expect(errorMessage(undefined)).toBe("undefined");
	});

	test("詳細には、スタックと元の例外が入る", () => {
		const details = errorDetails(new Error("outer", {cause: new TypeError("inner")}));
		expect(details).toContain("outer");
		expect(details).toContain("logger.test.ts");
		expect(details).toMatch(/^Caused by: .*inner/m);
	});

	test("cause が循環していても止まる", () => {
		const error = new Error("loop");
		error.cause = error;
		expect(errorDetails(error).split("Caused by:")).toHaveLength(5);
	});
});
