import {expect, spyOn, test} from "bun:test";
import fs from "node:fs";
import path from "node:path";
import * as fetcher from "../../generator/fetch";
import * as runnerClient from "../../runnerClient";
import {TEST_SETTINGS_FILE} from "../../testSettings";
import {problemFolder} from "../localSamples";
import {GenCommand} from "./GenCommand";

test.each([
	{existing: "1.out", written: ["1.out", "gen.json"]},
	{existing: "1.in", written: ["1.in", "gen.json"]},
	{existing: "1.txt", written: ["1.txt", "gen.json"]},
	{existing: "1.ans", written: ["1.ans", "gen.json"]},
	{existing: "memo.md", written: ["1.in", "1.out", "gen.json", "memo.md"]},
])("入力例か出力例が1つでもあれば、例を書かない（$existing があるフォルダ）", async ({existing, written}) => {
	const sourceFile = path.join(path.dirname(TEST_SETTINGS_FILE), `gen-${existing}`, "src", "java", "A.java");
	const folder = problemFolder(sourceFile);
	fs.mkdirSync(folder, {recursive: true});
	fs.writeFileSync(path.join(folder, existing), "mine\n");
	using _log = spyOn(console, "log").mockImplementation(() => {});
	using _online = spyOn(runnerClient, "requireOnline").mockResolvedValue(undefined);
	using _fetch = spyOn(fetcher, "problemText").mockResolvedValue({
		format: ["$N$"], clauses: ["$1 \\leq N \\leq 10$"], samples: [{input: "3\n", output: "answer\n"}], fetched: true,
	});

	expect(await new GenCommand().execute(["abc400_a", sourceFile])).toBe(0);
	expect(fs.readdirSync(folder).sort()).toEqual([...written]);
	expect(fs.readFileSync(path.join(folder, existing), "utf8")).toBe("mine\n");
});

test.each(["1.in", "1.txt", "1.input"])("既存の gen.json を使うとき、%s の入力例が合わなければ失敗する", async name => {
	const sourceFile = path.join(path.dirname(TEST_SETTINGS_FILE), `gen-check-${name}`, "src", "java", "A.java");
	const folder = problemFolder(sourceFile);
	fs.mkdirSync(folder, {recursive: true});
	using _log = spyOn(console, "log").mockImplementation(() => {});
	using _online = spyOn(runnerClient, "requireOnline").mockResolvedValue(undefined);
	using _fetch = spyOn(fetcher, "problemText").mockResolvedValue({
		format: ["$N$"], clauses: ["$1 \\leq N \\leq 10$"], samples: [], fetched: true,
	});
	await new GenCommand().execute(["abc400_a", sourceFile]);

	fs.writeFileSync(path.join(folder, name), "3\n");
	expect(await new GenCommand().execute([sourceFile])).toBe(0);
	fs.writeFileSync(path.join(folder, name), "11\n");
	expect(await new GenCommand().execute([sourceFile])).toBe(1);
});
