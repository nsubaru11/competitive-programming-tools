import {afterEach, expect, mock, spyOn, test} from "bun:test";
import {Logger} from "@cp-tools/shared";
import {consoleHandler} from "@adapters/console-logger";

afterEach(() => {
	mock.restore();
});

test("下限以上の記録だけを、重大度に合う console の関数へ、例外ごと渡す", () => {
	const debug = spyOn(console, "debug").mockImplementation(() => undefined);
	const warn = spyOn(console, "warn").mockImplementation(() => undefined);
	const error = spyOn(console, "error").mockImplementation(() => undefined);
	const logger = new Logger([consoleHandler("CP Toolkit", "warn")]);
	const cause = new TypeError("bug");
	logger.debug("hidden");
	logger.warn("slow");
	logger.error("failed", cause);
	expect(debug).not.toHaveBeenCalled();
	expect(warn.mock.calls).toEqual([["[CP Toolkit] slow"]]);
	expect(error.mock.calls).toEqual([["[CP Toolkit] failed", cause]]);
});
