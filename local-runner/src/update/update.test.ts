import {afterEach, beforeEach, describe, expect, test} from "bun:test";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {errorText, Logger} from "@cp-tools/shared";
import {stripAnsi} from "../utils/color";
import {checkForUpdate, latestVersion, shouldCheckForUpdate} from "./check";
import {installPackage} from "./installer";
import {compareVersions, type FetchFunction, fetchLatestRelease, findPackageAsset, selectLatestRelease} from "./release";
import {createTestZip} from "./testZip";
import {findNewerRelease, installRelease} from "./update";

let dir: string;

beforeEach(() => {
	dir = fs.mkdtempSync(path.join(os.tmpdir(), "local-update-"));
});

afterEach(() => {
	fs.rmSync(dir, {recursive: true, force: true});
});

function write(relativePath: string, content: string): void {
	const file = path.join(dir, relativePath);
	fs.mkdirSync(path.dirname(file), {recursive: true});
	fs.writeFileSync(file, content);
}

function read(relativePath: string): string {
	return fs.readFileSync(path.join(dir, relativePath), "utf8");
}

/** 導入先にあるファイルの一覧。入れ替えのあとに、作業用のファイルが残っていないかを見る。 */
function listFiles(base = dir, prefix = ""): string[] {
	return fs.readdirSync(base, {withFileTypes: true}).flatMap(entry => entry.isDirectory()
		? listFiles(path.join(base, entry.name), `${prefix}${entry.name}/`)
		: [`${prefix}${entry.name}`]).sort();
}

describe("バージョンの比較", () => {
	test("数として比べ、足りない桁は 0 とみなす", () => {
		expect(compareVersions("1.10.0", "1.9.9")).toBeGreaterThan(0);
		expect(compareVersions("1.0.0", "1.0.1")).toBeLessThan(0);
		expect(compareVersions("2.0", "2.0.0")).toBe(0);
	});

	test("バージョンの形でないものは受け付けない", () => {
		expect(() => compareVersions("latest", "1.0.0")).toThrow("Not a version: latest");
		expect(() => compareVersions("1.0.0", "1.2.3-beta")).toThrow("Not a version: 1.2.3-beta");
		expect(() => compareVersions("v1.2.3", "1.0.0")).toThrow("Not a version: v1.2.3");
	});
});

function release(tag: string, extra: Record<string, unknown> = {}): Record<string, unknown> {
	const version = tag.replace("local-runner-v", "");
	return {
		tag_name: tag,
		draft: false,
		prerelease: false,
		assets: [{
			name: `local-runner-${version}.zip`,
			size: 10,
			browser_download_url: `https://example.invalid/${tag}.zip`,
			digest: `sha256:${"ab".repeat(32)}`,
		}],
		...extra,
	};
}

describe("selectLatestRelease", () => {
	test("公開済みの Local Runner の Release から、最も新しいものを選ぶ", () => {
		const selected = selectLatestRelease([
			release("local-runner-v1.2.0"),
			release("local-runner-v1.10.0"),
			release("local-runner-v2.0.0", {draft: true}),
			release("local-runner-v3.0.0", {prerelease: true}),
			release("legacy-userscripts-final"),
			release("local-runner-v9.9.9-beta"),
			release("local-runner-v1.9.0"),
		]);
		expect(selected?.version).toBe("1.10.0");
		expect(selected?.tag).toBe("local-runner-v1.10.0");
	});

	test("該当する Release が無ければ null を返す", () => {
		expect(selectLatestRelease([release("legacy-userscripts-final")])).toBeNull();
		expect(selectLatestRelease({message: "Not Found"})).toBeNull();
	});

	test("配布物の zip と、配布元の示す SHA-256 を読む", () => {
		const selected = selectLatestRelease([release("local-runner-v1.2.0", {
			assets: [
				{name: "notes.txt", size: 1, browser_download_url: "https://example.invalid/notes.txt"},
				{name: "local-runner-1.2.0.zip", size: 5, browser_download_url: "https://example.invalid/p.zip", digest: `sha256:${"CD".repeat(32)}`},
			],
		})])!;
		expect(findPackageAsset(selected)).toEqual({name: "local-runner-1.2.0.zip", size: 5, url: "https://example.invalid/p.zip", sha256: "cd".repeat(32)});
		expect(selected.assets[0]!.sha256).toBeNull();
		expect(findPackageAsset({...selected, assets: selected.assets.slice(0, 1)})).toBeNull();
	});
});

/** 決まった応答を返す、通信の代役。呼ばれた URL を記録する。 */
function fakeFetch(responses: Record<string, () => Response>): {fetchImpl: FetchFunction; urls: string[]} {
	const urls: string[] = [];
	return {
		urls,
		fetchImpl: async url => {
			urls.push(url);
			return responses[url]?.() ?? new Response("not found", {status: 404});
		},
	};
}

describe("fetchLatestRelease", () => {
	const api = "https://api.github.com/repos/someone/tools/releases?per_page=100";

	test("設定のリポジトリの Release の一覧を取得する", async () => {
		const {fetchImpl, urls} = fakeFetch({[api]: () => Response.json([release("local-runner-v1.1.0")])});
		expect((await fetchLatestRelease("someone/tools", fetchImpl))?.version).toBe("1.1.0");
		expect(urls).toEqual([api]);
	});

	test("取得できなければ、理由を付けてエラーにする", async () => {
		const limited = fakeFetch({[api]: () => new Response("", {status: 403})});
		expect(await fetchLatestRelease("someone/tools", limited.fetchImpl).catch(errorText)).toContain("request limit of GitHub");
		const missing = fakeFetch({});
		expect(await fetchLatestRelease("someone/tools", missing.fetchImpl).catch(errorText)).toContain('Check "update.repository"');
		const down = fakeFetch({[api]: () => new Response("", {status: 503})});
		expect(await fetchLatestRelease("someone/tools", down.fetchImpl).catch(errorText)).toContain("GitHub may be down");
		const offline: FetchFunction = async () => { throw new TypeError("getaddrinfo ENOTFOUND api.github.com"); };
		await expect(fetchLatestRelease("someone/tools", offline)).rejects.toThrow("Could not connect to GitHub");
	});

	test("今より新しい Release だけを返す", async () => {
		const {fetchImpl} = fakeFetch({[api]: () => Response.json([release("local-runner-v1.1.0")])});
		expect((await findNewerRelease("someone/tools", "1.0.0", fetchImpl))?.version).toBe("1.1.0");
		expect(await findNewerRelease("someone/tools", "1.1.0", fetchImpl)).toBeNull();
		expect(await findNewerRelease("someone/tools", "2.0.0", fetchImpl)).toBeNull();
	});
});

describe("shouldCheckForUpdate", () => {
	const settings = (offline: boolean, check: boolean) => ({offline, update: {check, repository: "someone/tools"}});

	test("明示的に起動し、オンラインで、設定が有効なときだけ問い合わせる", () => {
		expect(shouldCheckForUpdate(settings(false, true), false)).toBe(true);
		expect(shouldCheckForUpdate(settings(false, true), true)).toBe(false);
		expect(shouldCheckForUpdate(settings(true, true), false)).toBe(false);
		expect(shouldCheckForUpdate(settings(false, false), false)).toBe(false);
	});
});

describe("checkForUpdate", () => {
	const api = "https://api.github.com/repos/someone/tools/releases?per_page=100";

	test("通信できなければ debug にだけ残し、新しい版があれば知らせて覚える", async () => {
		const messages: string[] = [];
		const logger = new Logger([{minLevel: "info", write: ({message}) => messages.push(stripAnsi(message))}]);
		await checkForUpdate("someone/tools", "1.0.0", logger, fakeFetch({}).fetchImpl);
		expect(messages).toEqual([]);
		expect(latestVersion()).toBeNull();

		const {fetchImpl} = fakeFetch({[api]: () => Response.json([release("local-runner-v1.1.0")])});
		await checkForUpdate("someone/tools", "1.0.0", logger, fetchImpl);
		expect(messages).toEqual(["Local Runner 1.1.0 is available (running: 1.0.0). Run lr update to install it."]);
		expect(latestVersion()).toBe("1.1.0");
	});
});

describe("installPackage", () => {
	/** files の中身を1つのフォルダに入れた配布物を、dir へ入れる。 */
	const install = (files: Record<string, string>) => installPackage(
		createTestZip([{name: "any-folder-name/"}, ...Object.entries(files).map(([name, data]) => ({name: `any-folder-name/${name}`, data}))]),
		dir,
		async () => undefined,
	);

	test("パッケージのファイルを入れ替え、ほかのファイルには触れない", async () => {
		write("README.md", "old readme");
		write("local-runner/bin/tool.cmd", "old tool");
		write("local-runner.settings.json", "{\"mine\": true}");
		await install({
			"README.md": "new readme",
			"local-runner/bin/tool.cmd": "new tool",
			"local-runner/bin/日本語.txt": "added",
		});
		expect(read("README.md")).toBe("new readme");
		expect(read("local-runner/bin/tool.cmd")).toBe("new tool");
		expect(read("local-runner/bin/日本語.txt")).toBe("added");
		expect(read("local-runner.settings.json")).toBe("{\"mine\": true}");
		expect(listFiles()).toEqual(["README.md", "local-runner.settings.json", "local-runner/bin/tool.cmd", "local-runner/bin/日本語.txt"]);
	});

	test.skipIf(process.platform === "win32")("Unix で作った zip の実行権限を戻す", async () => {
		await installPackage(createTestZip([{name: "top/tool", data: "x", mode: 0o755}, {name: "top/plain", data: "x", mode: 0o644}]), dir, async () => undefined);
		expect(fs.statSync(path.join(dir, "tool")).mode & 0o111).toBe(0o111);
		expect(fs.statSync(path.join(dir, "plain")).mode & 0o111).toBe(0);
	});

	test("壊れた zip と、最上位のフォルダが1つでない zip では、導入先を変えない", async () => {
		write("README.md", "old readme");
		const reject = async (archive: Uint8Array, message: string) => {
			let called = false;
			const installing = installPackage(archive, dir, async () => { called = true; });
			await expect(installing).rejects.toThrow(message);
			expect(called).toBe(false);
			expect(listFiles()).toEqual(["README.md"]);
			expect(read("README.md")).toBe("old readme");
		};
		const names = (...list: string[]) => createTestZip(list.map(name => ({name, data: "x"})));
		const broken = createTestZip([{name: "top/a.txt", data: "a"}, {name: "top/b.txt", data: "hello hello hello", stored: true}]);
		broken[broken.indexOf("hello")]! ^= 0xff;
		await reject(broken, "Could not extract the package");
		await reject(names("top/a.txt").subarray(0, -30), "Could not extract the package");
		await reject(Buffer.from("not a zip"), "Could not extract the package");
		await reject(createTestZip([]), "exactly one top folder");
		await reject(names("top/a.txt", "other/b.txt"), "exactly one top folder");
		await reject(names("file-at-the-top.txt"), "exactly one top folder");
		await reject(names("top/a.txt", "../outside.txt"), "exactly one top folder");
		await reject(names("top/a.txt", "/outside.txt"), "exactly one top folder");
		await reject(names("top/a.txt", "..\\outside.txt"), "exactly one top folder");
		await reject(names("top/a.txt", "C:/outside.txt"), "exactly one top folder");
		await reject(createTestZip([{name: "top/"}]), "The package is empty.");
	});

	test("入れ替えの前の処理が失敗したら、導入先を変えない", async () => {
		write("README.md", "old readme");
		const installing = installPackage(createTestZip([{name: "top/README.md", data: "new readme"}]), dir, async () => { throw new Error("still running"); });
		await expect(installing).rejects.toThrow("still running");
		expect(listFiles()).toEqual(["README.md"]);
		expect(read("README.md")).toBe("old readme");
	});

	test("入れ替えの途中で失敗したら、入れ替えたファイルを元に戻す", async () => {
		write("a.txt", "old a");
		write("b.txt", "old b");
		// blocker はファイルなので、その下にフォルダを作れずに失敗する
		write("blocker", "a file, not a folder");
		await expect(install({"a.txt": "new a", "b.txt": "new b", "blocker/c.txt": "new c"})).rejects.toThrow("The previous version was restored");
		expect(listFiles()).toEqual(["a.txt", "b.txt", "blocker"]);
		expect(read("a.txt")).toBe("old a");
		expect(read("b.txt")).toBe("old b");
	});
});

describe("installRelease", () => {
	const archive = createTestZip([{name: "package/"}, {name: "package/README.md", data: "new readme"}]);
	const sha256 = crypto.createHash("sha256").update(archive).digest("hex");
	const target = (digest: string | undefined) => ({
		version: "1.1.0",
		tag: "local-runner-v1.1.0",
		assets: [{name: "local-runner-1.1.0.zip", size: archive.length, url: "https://example.invalid/p.zip", sha256: digest ?? null}],
	});
	const options = (fetchImpl: FetchFunction, events: string[]) => ({
		installRoot: dir,
		fetchImpl,
		progress: () => undefined,
		beforeInstall: async (fileCount: number) => {
			events.push(`before install: ${fileCount}`);
		},
	});
	const download = () => fakeFetch({"https://example.invalid/p.zip": () => new Response(archive)});

	test("検証に通ったら、入れ替えの前の処理を呼んでから入れ替える", async () => {
		write("README.md", "old readme");
		const events: string[] = [];
		await installRelease(target(sha256), options(download().fetchImpl, events));
		expect(events).toEqual(["before install: 1"]);
		expect(read("README.md")).toBe("new readme");
	});

	test("SHA-256 が合わなければ、何も変えない", async () => {
		write("README.md", "old readme");
		const events: string[] = [];
		await expect(installRelease(target("00".repeat(32)), options(download().fetchImpl, events))).rejects.toThrow("does not match its checksum");
		expect(events).toEqual([]);
		expect(read("README.md")).toBe("old readme");
	});

	test("SHA-256 が示されていない配布物と、配布物の無い Release は入れない", async () => {
		const events: string[] = [];
		await expect(installRelease(target(undefined), options(download().fetchImpl, events))).rejects.toThrow("cannot be verified");
		await expect(installRelease({...target(sha256), assets: []}, options(download().fetchImpl, events))).rejects.toThrow("has no package");
		await expect(installRelease(target(sha256), options(fakeFetch({}).fetchImpl, events))).rejects.toThrow("Could not download");
		expect(events).toEqual([]);
	});
});
