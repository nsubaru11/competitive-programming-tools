import {describe, expect, test} from "bun:test";
import {allCommands} from "./commands/registry";
import {complete, type CompletionSources} from "./completion";

const sources: CompletionSources = {
	languages: () => ["java", "pypy"],
	headers: () => ["java", "short"],
	cachedTasks: () => ["abc448_d"],
};

function values(words: string[], current: string): string[] {
	return complete(words, current, allCommands(), sources).map(({value}) => value);
}

describe("complete", () => {
	test("コマンド名を、打ちかけの語で絞る", () => {
		expect(values([], "to")).toEqual(["tomain", "toclip"]);
		expect(values([], "")).toContain("completion");
		expect(values([], "")).not.toContain("daemon");
		expect(values(["help"], "st")).toEqual(["stop", "status"]);
	});

	test("オプションは、そのコマンドのものだけを出す", () => {
		expect(values(["tomain"], "--")).toContain("--force");
		expect(values(["tomain"], "--")).not.toContain("--wa-only");
		expect(values(["cacheclear"], "")).toEqual(["-a", "--all", "-t", "--task"]);
		expect(values(["test", "--"], "--")).toEqual([]);
	});

	test("値を取るオプションの後ろは、値を出す", () => {
		expect(values(["test", "--lang"], "p")).toEqual(["pypy"]);
		expect(values(["test"], "--lang=p")).toEqual(["--lang=pypy"]);
		expect(values(["test", "--lang", "="], "p")).toEqual(["pypy"]);
		expect(values(["test", "--lang"], "=")).toEqual(["java", "pypy"]);
		expect(values(["cacheclear", "--task"], "")).toEqual(["abc448_d"]);
	});

	test("ファイル名を打つ位置では、候補を出さない", () => {
		expect(values(["test"], "")).toEqual([]);
		expect(values(["setheader", "java"], "")).toEqual([]);
		expect(values(["setheader"], "")).toEqual(["java", "pypy", "short"]);
	});
});
