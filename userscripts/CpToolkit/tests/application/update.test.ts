import {describe, expect, test} from "bun:test";
import {changelogAnchor, httpsHostOf, isNewerVersion, readMetadataValue} from "@domain/update/version";
import type {HttpResponse} from "@application/ports/services";
import type {KeyValueStore, StoredValue} from "@application/ports/key-value-store";
import {wait} from "../support/dom";
import {createFakeUpdates, FakeHttpClient, MemoryStore} from "../support/fakes";

const HOUR_MS = 60 * 60 * 1000;

const UPDATE_URL = "https://updates.example/scripts/1/tool.meta.js";

const DOWNLOAD_URL = "https://updates.example/scripts/1/tool.user.js";

function header(version: string): string {
	return `// ==UserScript==\n// @name        CP Toolkit\n// @version     ${version}\n// @grant       none\n// ==/UserScript==\n`;
}

describe("バージョンとヘッダー", () => {
	test("数として比べ、読めないものは新しいとみなさない", () => {
		expect(isNewerVersion("2.10.0", "2.9.9")).toBe(true);
		expect(isNewerVersion("2.0.0", "2.0.0")).toBe(false);
		expect(isNewerVersion("1.9.9", "2.0.0")).toBe(false);
		expect(isNewerVersion("2.1", "2.0.5")).toBe(true);
		expect(isNewerVersion("", "2.0.0")).toBe(false);
		expect(isNewerVersion("3.0.0-beta", "2.0.0")).toBe(false);
	});

	test("変更履歴の見出しの anchor は、版から . を除いた形にする", () => {
		expect(changelogAnchor("3.3.0")).toBe("330");
		expect(changelogAnchor("1.0.38")).toBe("1038");
	});

	test("ヘッダーから項目の値を読む", () => {
		const text = `${header("2.1.0")}// @version 9.9.9 は本文の中\n`;
		expect(readMetadataValue(text, "version")).toBe("2.1.0");
		expect(readMetadataValue("// @updateURL   https://updates.example/a.meta.js  \r\n", "updateURL")).toBe("https://updates.example/a.meta.js");
		expect(readMetadataValue(text, "downloadURL")).toBeNull();
		expect(readMetadataValue("// @noframes\n", "noframes")).toBeNull();
	});

	test("https の URL のホストだけを返す", () => {
		expect(httpsHostOf("https://Updates.Example/scripts/1.meta.js")).toBe("updates.example");
		expect(httpsHostOf("https://updates.example")).toBe("updates.example");
		expect(httpsHostOf("http://updates.example/a.js")).toBeNull();
		expect(httpsHostOf("https://user@evil.example/a.js")).toBeNull();
		expect(httpsHostOf("file:///C:/a.user.js")).toBeNull();
	});
});

describe("更新の確認", () => {
	const setup = (respond: () => HttpResponse, host: {updateUrl?: string | null; downloadUrl?: string | null; version?: string} = {}) => {
		const http = new FakeHttpClient(respond);
		const state = new MemoryStore();
		const updates = createFakeUpdates({
			host: {version: "2.0.0", updateUrl: UPDATE_URL, downloadUrl: DOWNLOAD_URL, ...host},
			http,
			state,
		});
		return {http, state, updates};
	};

	test("導入元のヘッダーを取得し、新しいバージョンと入手先を返す", async () => {
		const {http, updates} = setup(() => ({status: 206, text: header("2.1.0")}));
		expect(updates.status()).toEqual({current: "2.0.0", latest: null, downloadUrl: null, localBuildAvailable: null});
		expect(await updates.check(100 * HOUR_MS)).toEqual({current: "2.0.0", latest: "2.1.0", downloadUrl: DOWNLOAD_URL, localBuildAvailable: null, outcome: "checked"});
		expect(http.requests).toEqual([{url: UPDATE_URL, headers: {Range: "bytes=0-8191"}, timeoutMs: 10_000}]);
		// 結果はキャッシュにあり、通信せずに読める
		expect(updates.status().latest).toBe("2.1.0");
	});

	test("同じか古いバージョンなら、更新なしとする", async () => {
		expect((await setup(() => ({status: 200, text: header("2.0.0")})).updates.check(100 * HOUR_MS)).latest).toBeNull();
		expect((await setup(() => ({status: 200, text: header("1.9.0")})).updates.check(100 * HOUR_MS)).latest).toBeNull();
	});

	test("前回の確認の開始から24時間が経つまでは通信しない", async () => {
		const {http, updates} = setup(() => ({status: 200, text: header("2.1.0")}));
		await updates.check(100 * HOUR_MS);
		await updates.check(100 * HOUR_MS + 1);
		await updates.check(100 * HOUR_MS + 24 * HOUR_MS - 1);
		expect(http.requests.length).toBe(1);
		await updates.check(100 * HOUR_MS + 24 * HOUR_MS);
		expect(http.requests.length).toBe(2);
	});

	test("取得に失敗しても、キャッシュした結果を保ち、間隔が空くまで繰り返さない", async () => {
		let fail = false;
		const {http, updates} = setup(() => {
			if (fail) throw new Error("offline");
			return {status: 200, text: header("2.1.0")};
		});
		await updates.check(100 * HOUR_MS);
		fail = true;
		expect(await updates.check(200 * HOUR_MS)).toMatchObject({latest: "2.1.0", outcome: "failed"});
		await updates.check(200 * HOUR_MS + 1);
		expect(http.requests.length).toBe(2);
	});

	test("ヘッダーを読めない応答は無視する", async () => {
		expect((await setup(() => ({status: 404, text: header("9.9.9")})).updates.check(100 * HOUR_MS)).latest).toBeNull();
		expect(await setup(() => ({status: 200, text: "<html>not a script</html>"})).updates.check(100 * HOUR_MS)).toMatchObject({latest: null, outcome: "failed"});
		expect(await setup(() => ({status: 200, text: header("invalid")})).updates.check(100 * HOUR_MS)).toMatchObject({latest: null, outcome: "failed"});
	});

	test("更新元が無いか、通信してよい配布元でなければ確かめない", async () => {
		for (const updateUrl of [null, "https://other.example/tool.meta.js", "http://updates.example/tool.meta.js"]) {
			const {http, updates} = setup(() => ({status: 200, text: header("2.1.0")}), {updateUrl, downloadUrl: null});
			expect(await updates.check(100 * HOUR_MS)).toEqual({current: "2.0.0", latest: null, downloadUrl: null, localBuildAvailable: null, outcome: "skipped"});
			expect(http.requests).toEqual([]);
		}
	});

	test("@updateURL が無ければ @downloadURL で確かめる。入手先は @downloadURL だけを使う", async () => {
		const byDownload = setup(() => ({status: 200, text: header("2.1.0")}), {updateUrl: null});
		expect((await byDownload.updates.check(100 * HOUR_MS)).latest).toBe("2.1.0");
		expect(byDownload.http.requests[0]!.url).toBe(DOWNLOAD_URL);
		const byUpdate = setup(() => ({status: 200, text: header("2.1.0")}), {downloadUrl: null});
		expect(await byUpdate.updates.check(100 * HOUR_MS)).toEqual({current: "2.0.0", latest: "2.1.0", downloadUrl: null, localBuildAvailable: null, outcome: "checked"});
	});

	test("新しいバージョンは、バージョンごとに1回だけ知らせる", async () => {
		let version = "2.0.0";
		const {updates} = setup(() => ({status: 200, text: header(version)}));
		await updates.check(100 * HOUR_MS);
		expect(updates.claimNotification()).toBe(false);
		version = "2.1.0";
		await updates.check(200 * HOUR_MS);
		expect(updates.claimNotification()).toBe(true);
		expect(updates.claimNotification()).toBe(false);
		version = "2.2.0";
		await updates.check(300 * HOUR_MS);
		expect(updates.claimNotification()).toBe(true);
		expect(updates.claimNotification()).toBe(false);
	});

	test("開発版は手動でローカル本体を読み直し、同じ版でもビルド時刻で判定する", async () => {
		const url = "file:///C:/dev/CpToolkit.body.js";
		const builtAt = "2026-12-04T02:00:00.000Z";
		let latest = builtAt;
		const http = new FakeHttpClient(() => ({status: 0, text: `// @buildTime ${latest}\n(() => {})();`}));
		const updates = createFakeUpdates({developmentBuild: {url, builtAt}, http});
		expect(updates.status().localBuildAvailable).toBe(false);
		expect((await updates.check(100 * HOUR_MS)).outcome).toBe("skipped");
		expect(http.requests).toHaveLength(0);
		expect(await updates.checkLocalBuild()).toMatchObject({localBuildAvailable: false, outcome: "checked"});
		latest = "2026-12-04T02:00:00.001Z";
		expect(await updates.checkLocalBuild()).toMatchObject({localBuildAvailable: true, outcome: "checked", downloadUrl: null});
		expect(http.requests[1]).toEqual({url, timeoutMs: 10_000});
		latest = "invalid";
		expect((await updates.checkLocalBuild()).outcome).toBe("failed");
		expect(updates.claimNotification()).toBe(false);
	});

	test("公開版では、ローカル本体を読み直さない", async () => {
		const {http, updates} = setup(() => ({status: 200, text: header("2.1.0")}));
		expect((await updates.checkLocalBuild()).outcome).toBe("skipped");
		expect(http.requests).toEqual([]);
	});

	test("更新した後は、通信しなくても更新なしになる", async () => {
		const {state, updates} = setup(() => ({status: 200, text: header("2.1.0")}));
		await updates.check(100 * HOUR_MS);
		expect(createFakeUpdates({host: {version: "2.1.0"}, state}).status().latest).toBeNull();
		expect(createFakeUpdates({host: {version: "2.2.0"}, state}).status().latest).toBeNull();
	});

	test("記憶している結果が変わると、別のタブでの変更も含めて知らせる", async () => {
		const {state, updates} = setup(() => ({status: 200, text: header("2.1.0")}));
		const seen: Array<string | null> = [];
		updates.subscribe(() => seen.push(updates.status().latest));
		await updates.check(100 * HOUR_MS);
		expect(seen.at(-1)).toBe("2.1.0");
		state.changeRemotely("update:state", {latest: "2.2.0", checkedAt: 0, notified: ""});
		expect(seen.at(-1)).toBe("2.2.0");
	});

	test("壊れた保存値は、初めての確認として扱う", async () => {
		const {state, updates} = setup(() => ({status: 200, text: header("2.1.0")}));
		state.set("update:state", {latest: 5, checkedAt: "yesterday"});
		expect(updates.status().latest).toBeNull();
		expect((await updates.check(100 * HOUR_MS)).latest).toBe("2.1.0");
	});
});

/** タブごとの読み書きは即座に反映し、ほかのタブへは遅れて伝わる保存先。全サイトのタブで共有する。 */
class SharedStorage {
	private readonly tabs: MemoryStore[] = [];
	private readonly delayMs: number;

	constructor(delayMs: number) {
		this.delayMs = delayMs;
	}

	openTab(): KeyValueStore {
		const tab = new MemoryStore();
		this.tabs.push(tab);
		return {
			get: key => tab.get(key),
			set: (key: string, value: StoredValue) => {
				tab.set(key, value);
				setTimeout(() => {
					for (const other of this.tabs) if (other !== tab) other.changeRemotely(key, value);
				}, this.delayMs);
			},
			subscribeRemote: (key, listener) => tab.subscribeRemote(key, listener),
		};
	}
}

describe("複数のタブでの更新の確認", () => {
	const SETTLE_MS = 40;

	const openTabs = (count: number, delayMs: number) => {
		const storage = new SharedStorage(delayMs);
		const http = new FakeHttpClient(() => ({status: 200, text: header("2.1.0")}));
		const open = () => createFakeUpdates({
			host: {version: "2.0.0", updateUrl: UPDATE_URL, downloadUrl: DOWNLOAD_URL},
			http,
			state: storage.openTab(),
			settle: () => wait(SETTLE_MS),
		});
		return {http, tabs: Array.from({length: count}, open)};
	};

	test("保存値が遅れて伝わっても、続けて開いたタブのうち1つだけが通信し、結果は全部のタブに伝わる", async () => {
		const {http, tabs} = openTabs(4, 5);
		await Promise.all(tabs.map(async (tab, index) => {
			await wait(index * 15);
			await tab.check(100 * HOUR_MS + index);
		}));
		await wait(20);
		expect(http.requests).toHaveLength(1);
		expect(tabs.map(tab => tab.status().latest)).toEqual(Array(4).fill("2.1.0"));
	});

	test("同時に開いたタブが重ねて通信することはない。どれも進まなければ、次に開いたタブが確認する", async () => {
		const {http, tabs} = openTabs(2, 5);
		await Promise.all(tabs.map(tab => tab.check(100 * HOUR_MS)));
		expect(http.requests.length).toBeLessThanOrEqual(1);
		await tabs[0]!.check(100 * HOUR_MS + 1);
		expect(http.requests).toHaveLength(1);
	});

	test("確認を始める前に閉じたタブがあっても、次に開いたタブが確認する", async () => {
		const state = new MemoryStore();
		void createFakeUpdates({host: {updateUrl: UPDATE_URL}, state, settle: () => new Promise(() => undefined)}).check(100 * HOUR_MS);
		const http = new FakeHttpClient(() => ({status: 200, text: header("2.1.0")}));
		expect((await createFakeUpdates({host: {updateUrl: UPDATE_URL}, http, state}).check(100 * HOUR_MS + 1)).outcome).toBe("checked");
	});
});
