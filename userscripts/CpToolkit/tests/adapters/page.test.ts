import {afterEach, describe, expect, mock, spyOn, test} from "bun:test";
import {errorText} from "@cp-tools/shared";
import {cannotRetry} from "@application/ports/request-failure";
import {PageCodeEditorLocator} from "@adapters/page/code-editors";
import {DocumentLifecycle} from "@adapters/page/document-lifecycle";
import {watchDomChanges} from "@adapters/page/dom-changes";
import {SameOriginHttpClient} from "@adapters/page/same-origin-http-client";
import {WorkerTicker} from "@adapters/page/worker-ticker";

const setReadyState = (value: DocumentReadyState): void => {
	Object.defineProperty(document, "readyState", {value, configurable: true});
};

describe("SameOriginHttpClient", () => {
	test("別のサイトへは送らない", async () => {
		const client = new SameOriginHttpClient();
		await expect(client.send({url: "https://evil.example/data"})).rejects.toThrow("Cross-origin");
	});

	/** 通信を代役に替えて送り、投げられた例外を返す。 */
	async function failureOf(send: (init: RequestInit) => Promise<Response>, timeoutMs?: number): Promise<unknown> {
		const fetching = spyOn(globalThis, "fetch").mockImplementation(((_url: string, init: RequestInit) => send(init)) as typeof fetch);
		try {
			return await new SameOriginHttpClient().send({url: "/custom_test/json", timeoutMs}).catch((error: unknown) => error);
		} finally {
			fetching.mockRestore();
		}
	}

	test("タイムアウトと、つながらない失敗を区別して、送り先を示す", async () => {
		const timedOut = await failureOf(({signal}) => new Promise((_resolve, reject) => {
			signal!.addEventListener("abort", () => reject(signal!.reason));
		}), 1);
		expect(errorText(timedOut)).toBe("Request timed out: /custom_test/json");
		expect(cannotRetry(timedOut)).toBe(true);

		const offline = await failureOf(() => Promise.reject(new TypeError("Failed to fetch")), 1000);
		expect(errorText(offline)).toBe("Request failed: /custom_test/json (Failed to fetch)");
		expect(cannotRetry(offline)).toBe(false);
	});
});

describe("watchDomChanges", () => {
	const nextFrame = () => new Promise(resolve => setTimeout(resolve, 20));
	const change = () => document.body.append(document.createElement("div"));

	test("同じフレームの変化は1回にまとめて知らせ、止めた受け取り口は呼ばない", async () => {
		const first = mock(), second = mock();
		const controller = new AbortController();
		const stop = watchDomChanges(first);
		watchDomChanges(second, controller.signal);
		change();
		await Promise.resolve();
		change();
		await nextFrame();
		expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 1]);

		stop();
		controller.abort();
		change();
		await nextFrame();
		expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 1]);
	});
});

describe("PageCodeEditorLocator", () => {
	const globals = globalThis as {unsafeWindow?: unknown};
	const target = {editor: "ace", editorElements: ["#editor"], submitButtons: []} as const;

	afterEach(() => {
		delete globals.unsafeWindow;
	});

	test("同じ条件の探索は1本にまとめる", async () => {
		globals.unsafeWindow = {};
		const locator = new PageCodeEditorLocator();
		const first = locator.locate(target, {timeoutMs: 10});
		expect(locator.locate(target, {timeoutMs: 10})).toBe(first);
		expect(await first).toBeNull();
	});

	test("AtCoder で未ログインなら提出欄を待つ監視を始めない", async () => {
		globals.unsafeWindow = {userScreenName: ""};
		const observe = spyOn(MutationObserver.prototype, "observe");
		try {
			expect(await new PageCodeEditorLocator("atcoder").locate(target, {timeoutMs: 10})).toBeNull();
			expect(observe).not.toHaveBeenCalled();
		} finally {
			observe.mockRestore();
		}
	});

	test.each([
		["ログイン中の AtCoder", "atcoder", "tester"],
		["ログイン情報がまだない AtCoder", "atcoder", undefined],
		["Codeforces", "codeforces", ""],
	])("%s では後から作られるエディタを待つ", async (_, judgeId, userScreenName) => {
		globals.unsafeWindow = {userScreenName, ace: {edit: () => ({})}};
		const found = new PageCodeEditorLocator(judgeId).locate(target, {timeoutMs: 100});
		document.body.innerHTML = '<div id="editor"></div>';
		expect(await found).not.toBeNull();
	});

	test("見つからなかった結果は残さず、あとから探し直せる", async () => {
		const editor = {getSession: () => ({})};
		const locator = new PageCodeEditorLocator();
		globals.unsafeWindow = {};
		expect(await locator.locate(target, {timeoutMs: 10})).toBeNull();

		document.body.innerHTML = '<div id="editor"></div>';
		globals.unsafeWindow = {ace: {edit: () => editor}};
		expect(await locator.locate(target, {timeoutMs: 10})).not.toBeNull();
	});

	test("エディタを作り直すサイトでは、現れるまで待ち、新しいエディタにも貼り付けの受け取り口を付ける", async () => {
		// DOM の変化は次の描画フレームで知らされる
		const flush = () => new Promise(resolve => setTimeout(resolve, 20));
		const listeners: Array<(event: {text: string}) => void> = [];
		const create = (value: string) => ({
			getValue: () => value,
			on: (_name: string, listener: (event: {text: string}) => void) => listeners.push(listener),
		});
		let current = create("first");
		document.body.innerHTML = "";
		globals.unsafeWindow = {ace: {edit: () => current}};
		const locator = new PageCodeEditorLocator();
		const found = locator.locate({...target, replacesEditor: true}, {timeoutMs: 1});
		await new Promise(resolve => setTimeout(resolve, 5));
		document.body.innerHTML = '<div id="editor"></div>';
		const editor = (await found)!;
		const pasted: string[] = [];
		editor.onPaste(text => pasted.push(text));
		current = create("second");
		document.body.innerHTML = '<div id="editor"></div>';
		await flush();
		expect(editor.getValue()).toBe("second");
		listeners.at(-1)!({text: "pasted"});
		expect(pasted).toEqual(["pasted"]);
		expect(listeners).toHaveLength(2);

		// 止めた後は、作り直されたエディタを追わない
		locator.dispose();
		current = create("third");
		document.body.innerHTML = '<div id="editor"></div>';
		await flush();
		expect(listeners).toHaveLength(2);
		document.body.innerHTML = "";
	});
});

describe("WorkerTicker", () => {
	const originalWorker = globalThis.Worker;
	const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

	class FakeWorker {
		static last: FakeWorker | null = null;
		onmessage: (() => void) | null = null;
		onerror: (() => void) | null = null;
		terminated = false;

		constructor() {
			FakeWorker.last = this;
		}

		postMessage(): void {
		}

		terminate(): void {
			this.terminated = true;
		}
	}

	afterEach(() => {
		globalThis.Worker = originalWorker;
	});

	test("Worker の通知で呼び出し、止めると終了する", () => {
		globalThis.Worker = FakeWorker as unknown as typeof Worker;
		let ticks = 0;
		const stop = new WorkerTicker().start(100, () => ticks++);
		FakeWorker.last?.onmessage?.();
		expect(ticks).toBe(1);
		stop();
		expect(FakeWorker.last?.terminated).toBe(true);
	});

	test("生成時と初回送信時の例外でも URL と作成済みの Worker を解放する", () => {
		const revoke = spyOn(URL, "revokeObjectURL");
		try {
			for (const failEarly of [true, false]) {
				FakeWorker.last = null;
				globalThis.Worker = class extends FakeWorker {
					constructor() {
						if (failEarly) throw new Error("blocked");
						super();
					}

					override postMessage(): void {
						throw new Error("failed");
					}
				} as unknown as typeof Worker;
				new WorkerTicker().start(100, () => {})();
				if (!failEarly) expect((FakeWorker.last as FakeWorker | null)?.terminated).toBe(true);
			}
			expect(revoke).toHaveBeenCalledTimes(2);
		} finally {
			revoke.mockRestore();
		}
	});

	test("Worker を作れないページでは通常のタイマーで動く", async () => {
		globalThis.Worker = class {
			constructor() {
				throw new Error("blocked");
			}
		} as unknown as typeof Worker;
		let ticks = 0;
		const stop = new WorkerTicker().start(1, () => ticks++);
		await wait(20);
		stop();
		expect(ticks).toBeGreaterThan(0);
	});

	test("Worker の読み込みに失敗したら通常のタイマーへ切り替える", async () => {
		globalThis.Worker = FakeWorker as unknown as typeof Worker;
		let ticks = 0;
		const stop = new WorkerTicker().start(1, () => ticks++);
		FakeWorker.last?.onerror?.();
		expect(FakeWorker.last?.terminated).toBe(true);
		await wait(20);
		stop();
		const stopped = ticks;
		expect(stopped).toBeGreaterThan(0);
		await wait(20);
		expect(ticks).toBe(stopped);
	});
});

describe("DocumentLifecycle", () => {
	afterEach(() => {
		delete (document as {readyState?: DocumentReadyState}).readyState;
	});

	test("ready はサイトの DOMContentLoaded の処理が終わるまで待つ", async () => {
		setReadyState("loading");
		let reached = false;
		const ready = new DocumentLifecycle().reach("ready").then(() => {
			reached = true;
		});
		document.dispatchEvent(new Event("DOMContentLoaded"));
		for (let index = 0; index < 5; index++) await Promise.resolve();
		expect(reached).toBe(false);
		await ready;
		expect(reached).toBe(true);
	});

	test("parsed は DOMContentLoaded の直後に到達する", async () => {
		setReadyState("loading");
		let reached = false;
		const parsed = new DocumentLifecycle().reach("parsed").then(() => {
			reached = true;
		});
		document.dispatchEvent(new Event("DOMContentLoaded"));
		for (let index = 0; index < 5; index++) await Promise.resolve();
		expect(reached).toBe(true);
		await parsed;
	});

	test("読み込みが終わっていればすぐに到達する", async () => {
		setReadyState("complete");
		await new DocumentLifecycle().reach("ready");
		await new DocumentLifecycle().reach("load");
	});
});
