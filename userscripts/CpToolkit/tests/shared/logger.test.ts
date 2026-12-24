import {describe, expect, test} from "bun:test";
import {type LogLevel, Logger, type LogRecord} from "@cp-tools/shared";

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
