import {afterAll, afterEach, beforeEach, describe, expect, spyOn, test} from "bun:test";
import childProcess from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {errorText} from "@cp-tools/shared";

// 利用者の設定とキャッシュに触れないよう、一時フォルダを設定とホームにする。通信はすべて代役で受ける。
await import("../testSettings");
const {CLI_CONFIG, SETTINGS} = await import("../config");
const {launchFlags} = await import("./ensureServer");
const {getCommand} = await import("./commands/registry");
const {writeCachedSamples} = await import("./sampleCache");
const {createTask} = await import("./task");

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cli-offline-"));
const sourceFile = path.join(dir, "A.java");
const saved = {offline: SETTINGS.offline, autoStart: SETTINGS.server.autoStart, USERPROFILE: process.env.USERPROFILE, HOME: process.env.HOME};
fs.writeFileSync(sourceFile, "class Main {}");
fs.writeFileSync(path.join(dir, "A.in"), "1\n");
fs.writeFileSync(path.join(dir, "A.out"), "2\n");

/** 稼働中のサーバーの offline。停止中は null。 */
let serverOffline: boolean | null;
let external: string[];

function respond(body: {mode: string}): Response {
	switch (body.mode) {
		case "status":
			return Response.json({status: "running", offline: serverOffline, pid: 1, languages: [], skippedLanguages: []});
		case "prepare":
			return Response.json({status: "success", sourceCode: "class Main {}", diagnostics: "", inlinedClasses: [], diagnosticItems: [], programId: "p"});
		default:
			return Response.json({status: "success", exitCode: 0, stdout: "2\n", stderr: "", time: 1, stdoutTruncated: false, stderrTruncated: false, memory: 0});
	}
}

const run = async (name: string, ...args: string[]): Promise<number | string> => {
	try {
		return await getCommand(name)!.execute(args);
	} catch (error) {
		return errorText(error);
	}
};

beforeEach(() => {
	process.env.USERPROFILE = dir;
	process.env.HOME = dir;
	SETTINGS.offline = false;
	// 停止中のときに、本物のサーバーを起動しない
	SETTINGS.server.autoStart = false;
	serverOffline = false;
	external = [];
	spyOn(console, "log").mockImplementation(() => undefined);
	spyOn(globalThis, "fetch").mockImplementation((async (input: string | URL | Request, init?: RequestInit) => {
		const url = String(input);
		if (new URL(url).origin === new URL(CLI_CONFIG.defaultLocalRunnerUrl).origin) {
			if (serverOffline === null) throw new TypeError("connection refused");
			return respond(JSON.parse(String(init?.body)) as {mode: string});
		}
		external.push(url);
		return new Response("", {status: 503});
	}) as typeof fetch);
});

afterEach(() => {
	fs.rmSync(path.join(dir, ".atcoder"), {recursive: true, force: true});
	(console.log as unknown as {mockRestore(): void}).mockRestore();
	(globalThis.fetch as unknown as {mockRestore(): void}).mockRestore();
});

afterAll(() => {
	SETTINGS.offline = saved.offline;
	SETTINGS.server.autoStart = saved.autoStart;
	for (const key of ["USERPROFILE", "HOME"] as const) {
		const value = saved[key];
		if (value === undefined) delete process.env[key];
		else process.env[key] = value;
	}
	fs.rmSync(dir, {recursive: true, force: true});
});

const networkCommands = [
	["submit", "abc001_1", sourceFile],
	["submit", "-f", "abc001_1", sourceFile],
	["gen", "abc001_1", sourceFile],
	["update"],
	["update", "--check"],
] as const;

describe("オフライン", () => {
	test("サーバーの起動の条件に、自動起動とオフラインを渡す", () => {
		expect(launchFlags(true, false)).toEqual([]);
		expect(launchFlags(false, false)).toEqual(["--auto-start"]);
		expect(launchFlags(true, true)).toEqual(["--offline"]);
		expect(launchFlags(false, true)).toEqual(["--auto-start", "--offline"]);
	});

	test("localtest に続けて test を実行しても、サンプルの有無によらず外部と通信しない", async () => {
		SETTINGS.offline = true;
		serverOffline = true;
		expect(await run("localtest", sourceFile, dir)).toBe(0);
		expect(await run("test", "abc001_1", sourceFile)).toContain("cannot download missing samples");
		writeCachedSamples(createTask("abc001", "abc001_1"), {samples: [{index: 1, input: "1\n", expectedOutput: "2\n"}]});
		expect(await run("test", "abc001_1", sourceFile)).toBe(0);
		expect(external).toEqual([]);
	});

	test("停止中なら、サーバーもオフラインの自動起動にし、localtest に続く test も外部と通信しない", async () => {
		SETTINGS.offline = true;
		SETTINGS.server.autoStart = true;
		serverOffline = null;
		const launched: string[] = [];
		const spawn = spyOn(childProcess, "spawn").mockImplementation(((_command: string, args: string[]) => {
			launched.push(args.join(" "));
			serverOffline = true;
			return {unref: () => undefined};
		}) as unknown as typeof childProcess.spawn);
		const log = spyOn(console, "error").mockImplementation(() => undefined);
		try {
			expect(await run("localtest", sourceFile, dir)).toBe(0);
			expect(await run("test", "abc001_1", sourceFile)).toContain("cannot download missing samples");
			writeCachedSamples(createTask("abc001", "abc001_1"), {samples: [{index: 1, input: "1\n", expectedOutput: "2\n"}]});
			expect(await run("test", "abc001_1", sourceFile)).toBe(0);
		} finally {
			spawn.mockRestore();
			log.mockRestore();
		}
		expect(launched).toHaveLength(1);
		expect(launched[0]).toContain("--auto-start --offline");
		expect(external).toEqual([]);
	});

	for (const [state, server] of [["停止中", null], ["オフラインで稼働中", true], ["オンラインで稼働中", false]] as const) {
		test(`設定がオフラインなら、サーバーが${state}でも、通信するコマンドは理由を示して止まる`, async () => {
			SETTINGS.offline = true;
			serverOffline = server;
			for (const [name, ...args] of networkCommands) expect(await run(name, ...args)).toContain("Offline mode: cannot");
			expect(external).toEqual([]);
		});
	}

	test("サーバーだけがオフラインで動いていても、通信せずに起動し直すよう案内する", async () => {
		serverOffline = true;
		for (const [name, ...args] of [...networkCommands, ["test", "abc001_1", sourceFile]]) {
			const message = await run(name!, ...args);
			expect(message).toContain("The server is offline");
			expect(message).toContain("lr stop");
		}
		expect(external).toEqual([]);
	});

	test("serve は、動いているサーバーと設定が違えば、起動し直すよう案内する", async () => {
		expect(await run("serve")).toBe(0);
		SETTINGS.offline = true;
		expect(await run("serve")).toContain("different offline setting");
		serverOffline = true;
		expect(await run("serve")).toBe(0);
	});

	test("通常の設定では、サンプルの取得と更新の確認で通信する", async () => {
		await run("test", "abc001_1", sourceFile);
		await run("update", "--check");
		expect(external.map(url => new URL(url).hostname)).toEqual(["atcoder.jp", "api.github.com"]);
	});
});
