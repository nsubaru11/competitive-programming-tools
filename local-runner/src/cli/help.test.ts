import {describe, expect, test} from "bun:test";
import {allCommands, getCommand} from "./commands/registry";
import {extractGlobalFlags, hasHelpFlag, joinOptionValues} from "./globalOptions";
import {commandHelp, globalHelp, unknownCommand} from "./help";

describe("globalOptions", () => {
	test("値を空白で区切った指定は = の形にまとめ、-- より後は変えない", () => {
		expect(joinOptionValues(["--lang", "pypy", "D.py"])).toEqual(["--lang=pypy", "D.py"]);
		expect(joinOptionValues(["--header", "--full", "D.py"])).toEqual(["--header=", "--full", "D.py"]);
		expect(joinOptionValues(["--", "--lang", "pypy"])).toEqual(["--", "--lang", "pypy"]);
	});

	test("--help と共通オプションは -- より前だけを見る", () => {
		expect(hasHelpFlag(["D.java", "-h"])).toBe(true);
		expect(hasHelpFlag(["--", "--help"])).toBe(false);
		expect(extractGlobalFlags(["test", "--no-color", "--", "--offline"])).toEqual({args: ["test", "--", "--offline"], noColor: true, verbose: false, offline: false});
		expect(extractGlobalFlags(["--verbose", "test", "--offline", "--", "--verbose"])).toEqual({args: ["test", "--", "--verbose"], noColor: false, verbose: true, offline: true});
	});
});

describe("help", () => {
	test("全体のヘルプは、内部用の daemon を載せない", () => {
		const text = globalHelp(allCommands());
		expect(text).toContain("lr <command> [options]");
		expect(text).not.toContain("daemon");
	});

	test("コマンドのヘルプは、そのコマンドのオプションだけを載せる", () => {
		const text = commandHelp(getCommand("tomain")!);
		expect(text).toContain("lr tomain");
		expect(text).toContain("-f, --force");
		expect(text).not.toContain("--wa-only");
	});

	test("打ち間違いには、近いコマンドを挙げる", () => {
		expect(unknownCommand("tset", allCommands())).toBe([
			`unknown command "tset" for "lr"`, "", "Did you mean this?", "\ttest", "", "Run 'lr --help' for usage.",
		].join("\n"));
		expect(unknownCommand("zzzzzz", allCommands())).not.toContain("Did you mean");
	});
});
