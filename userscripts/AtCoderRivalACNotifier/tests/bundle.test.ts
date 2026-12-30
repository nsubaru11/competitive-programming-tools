import {afterEach, beforeAll, describe, expect, spyOn, test} from "bun:test";
import {join} from "node:path";
import {MINUTE_MS, rawRow, rawStandings} from "./fixtures";

// ビルド済みの配布物を、Tampermonkey の API と Worker を差し替えて実行する。先に build が必要。

const START = Date.parse("2026-12-22T18:00:00+09:00");
const DURATION_MS = 100 * MINUTE_MS;
/** 自分の成績の履歴。 */
const HISTORY = "users/me/history/json";

describe("配布物", () => {
	let code: string;
	let now = 0;
	let notifications: Array<{title: string; text: string}> = [];
	let requests: string[] = [];
	let tickers: Array<() => void> = [];
	const sources = new Map<string, string>();
	const commands = new Map<string, () => void>();
	const fetchMock = spyOn(globalThis, "fetch");
	const hasFocus = spyOn(document, "hasFocus");
	const listen = spyOn(document, "addEventListener");

	/** Worker のコードを、このスレッドで動かす。タイマーは tick() で進める。 */
	class InlineWorker {
		onmessage: ((event: {data: unknown}) => void) | null = null;
		onerror: ((event: {message: string}) => void) | null = null;

		constructor(url: string) {
			const reply = (data: unknown): void => this.onmessage?.({data});
			const timer = (callback: () => void): void => void tickers.push(callback);
			new Function("postMessage", "setInterval", sources.get(url) ?? "")(reply, timer);
		}

		terminate(): void {
			this.onmessage = null;
		}
	}

	class SourceBlob {
		readonly source: string;

		constructor([source = ""]: string[]) {
			this.source = source;
		}
	}

	const pageUrl = {
		createObjectURL({source}: SourceBlob): string {
			const url = `blob:${sources.size}`;
			sources.set(url, source);
			return url;
		},
		revokeObjectURL: () => undefined,
	};

	/** アイコンを読めないことにする。 */
	class BrokenImage {
		onerror?: () => void;

		set src(_: string) {
			this.onerror?.();
		}
	}

	const settle = () => new Promise(resolve => setTimeout(resolve, 5));

	async function run(stored: Record<string, unknown> = {}): Promise<void> {
		const api = {
			GM_getValue: (key: string, fallback: unknown) => stored[key] ?? fallback,
			GM_setValue: (key: string, value: unknown) => void (stored[key] = value),
			GM_registerMenuCommand: (label: string, action: () => void) => void commands.set(label, action),
			GM_notification: (details: {title: string; text: string}) => void notifications.push(details),
			GM_openInTab: () => undefined,
			unsafeWindow: {userScreenName: "me", startTime: START, endTime: START + DURATION_MS, getServerTime: () => now},
			Worker: InlineWorker,
			Blob: SourceBlob,
			URL: Object.assign(function PageUrl(path: string, base: string) {
				return new URL(path, base);
			}, pageUrl),
			Image: BrokenImage,
		};
		new Function(...Object.keys(api), code)(...Object.values(api));
		await settle();
	}

	async function tick(time: number): Promise<void> {
		now = time;
		for (const ticker of tickers) ticker();
		await settle();
	}

	const HEADING = '<div id="row"><span class="h2">A - Problem A</span></div>';
	const meter = () => document.querySelector("#row > div")?.shadowRoot?.querySelector(".meter");
	/** メーターに出ている人数。 */
	const count = () => meter()?.querySelector(".meter-count")?.textContent;

	const toastTitles = (): string[] => [...document.querySelectorAll("body > div")]
		.flatMap(host => [...host.shadowRoot?.querySelectorAll(".toast-title") ?? []].map(({textContent}) => textContent));

	beforeAll(async () => {
		code = await Bun.file(join(import.meta.dir, "../dist/AtCoderRivalACNotifier.user.js")).text();
	});

	afterEach(() => {
		notifications = [];
		requests = [];
		tickers = [];
		commands.clear();
		fetchMock.mockReset();
		hasFocus.mockReset();
		// 前のテストで動かしたスクリプトを、次のテストのイベントで動かさない
		for (const [type, listener] of listen.mock.calls) document.removeEventListener(type, listener);
		listen.mockClear();
	});

	/** 数は、失敗の HTTP の状態として返す。指定が無ければ、自分にはレートが無いことにする。 */
	function serve(responses: Readonly<Record<string, unknown>>): void {
		const respond = async (input: unknown): Promise<Response> => {
			const path = String(input).replace(/^https:\/\/atcoder\.jp\/(contests\/abc350\/)?/, "");
			requests.push(path);
			const body = {[HISTORY]: [], ...responses}[path];
			if (typeof body === "number") return new Response("", {status: body});
			return typeof body === "string" ? new Response(body) : Response.json(body);
		};
		fetchMock.mockImplementation(respond as typeof fetch);
	}

	test("コンテスト中は、順位表を読んで画面とデスクトップに知らせる", async () => {
		localStorage.setItem("fav", JSON.stringify(["alice"]));
		serve({"standings/json": rawStandings([rawRow("alice", [3])])});
		hasFocus.mockReturnValue(false);
		now = START + 10 * MINUTE_MS;
		await run();
		await tick(now + 1000);
		await tick(now + 1000);
		expect(requests).toEqual([HISTORY, "standings/json"]);
		expect(toastTitles()).toEqual(["alice"]);
		expect(notifications).toMatchObject([{title: "A alice 3:00", text: "Problem A"}]);
	});

	test("順位表を読めない状態が続くと、理由に合った案内を出す", async () => {
		localStorage.setItem("fav", JSON.stringify(["alice"]));
		serve({"standings/json": 503});
		const warn = spyOn(console, "warn");
		warn.mockReset();
		now = START + 10 * MINUTE_MS;
		await run();
		for (const minutes of [10, 20, 30, 31]) await tick(START + minutes * MINUTE_MS);
		expect(warn).toHaveBeenCalledTimes(3);
		warn.mockRestore();
		const [toast] = document.querySelector("body > div")!.shadowRoot!.querySelectorAll(".entry");
		expect(toast?.textContent).toBe("i順位表を読めませんAtCoder が混み合っているか、障害が起きています。読めるようになると、通知を再開します。");
	});

	test("バーチャルの登録のボタンを押すと、次に開いたページから自分の経過時間に合わせて知らせる", async () => {
		const virtualStart = START + 1000 * MINUTE_MS;
		localStorage.setItem("fav", JSON.stringify(["alice", "bob"]));
		serve({
			"virtual": `<div id="main-container"><time class="fixtime-second">${new Date(virtualStart).toISOString()}</time></div>`,
			"standings/json": rawStandings([rawRow("alice", [3])]),
			"standings/virtual/json": rawStandings([rawRow("alice", [1]), rawRow("bob", [2])]),
		});
		hasFocus.mockReturnValue(true);
		now = virtualStart - 1000;
		history.replaceState(null, "", "/contests/abc350/virtual");
		document.body.innerHTML = '<div id="main-container"><form action="/contests/abc350/virtual/register"></form></div>';
		await run();
		document.querySelector("form")!.dispatchEvent(new Event("submit", {cancelable: true}));
		expect(tickers).toHaveLength(0);

		history.replaceState(null, "", "/contests/abc350/tasks");
		await run();
		expect(requests).toEqual(["virtual", HISTORY]);
		await tick(virtualStart);
		await tick(virtualStart + 2 * MINUTE_MS);
		expect(toastTitles()).toEqual(["bob"]);
		await tick(virtualStart + 3 * MINUTE_MS);
		expect(toastTitles()).toEqual(["bob", "alice"]);
		expect(notifications).toEqual([]);
	});

	test("問題のページでは、レートの近い人の AC の人数をメーターで出す", async () => {
		const rows = Array.from({length: 10}, (_, index) => rawRow(`user${index}`, [index + 1]));
		serve({"standings/json": rawStandings(rows, false)});
		hasFocus.mockReturnValue(true);
		document.body.innerHTML = HEADING;
		now = START + 4 * MINUTE_MS;
		await run({settings: {peerRating: 1200}});
		expect(count()).toBe("集計中");
		await tick(now);
		await tick(now + 1000);
		expect(count()).toBe("10/10人");
	});

	test("終わったコンテストの問題のページでは最終の人数を出し、バーチャル参加が始まると0から数える", async () => {
		const virtualStart = START + 1000 * MINUTE_MS;
		serve({
			"virtual": `<div id="main-container"><time class="fixtime-second">${new Date(virtualStart).toISOString()}</time></div>`,
			"standings/json": rawStandings(Array.from({length: 10}, (_, index) => rawRow(`user${index}`, [index + 1]))),
		});
		hasFocus.mockReturnValue(true);
		document.body.innerHTML = HEADING;
		now = virtualStart - MINUTE_MS;
		await run({settings: {peerRating: 1200}});
		expect(count()).toBe("10/10人");
		expect(tickers).toHaveLength(0);

		// 別のタブで登録してから、このタブに戻る
		const starts = {abc350: {value: {startMs: null, stale: true}, savedAt: now}};
		localStorage.setItem("atcoder-rival-ac-notifier:virtual-starts", JSON.stringify(starts));
		now = virtualStart;
		document.dispatchEvent(new Event("visibilitychange"));
		await settle();
		await tick(virtualStart);
		await tick(virtualStart + 1000);
		expect(count()).toBe("0/10人");
		await tick(virtualStart + 3 * MINUTE_MS);
		expect(count()).toBe("3/10人");
	});

	test("レートが空欄なら、自分のレートに近い人の人数を出す", async () => {
		serve({
			[HISTORY]: [{IsRated: true, NewRating: 1204}],
			"standings/json": rawStandings(Array.from({length: 10}, (_, index) => rawRow(`user${index}`, [index + 1]))),
		});
		document.body.innerHTML = HEADING;
		now = START + 1000 * MINUTE_MS;
		const stored: Record<string, unknown> = {};
		await run(stored);
		expect(meter()?.textContent).toBe("レート1204±10010/10人");
		expect(requests).toEqual([HISTORY, "standings/json"]);
		// 値を保存すると、レートが変わっても追従しなくなる
		expect(stored).toEqual({});

		commands.get("設定を開く")!();
		await settle();
		const input = document.body.lastElementChild!.shadowRoot!.querySelector<HTMLInputElement>("input[type=text]")!;
		expect([input.value, input.placeholder]).toEqual(["", "自分：1204"]);
	});

	test("自分にレートが無ければ、終わったコンテストでは順位表を読まず、設定で入力するとメーターを出す", async () => {
		localStorage.setItem("fav", JSON.stringify(["alice"]));
		serve({"standings/json": rawStandings(Array.from({length: 10}, (_, index) => rawRow(`user${index}`, [index + 1])))});
		document.body.innerHTML = HEADING;
		now = START + 1000 * MINUTE_MS;
		const stored: Record<string, unknown> = {};
		await run(stored);
		expect(requests).toEqual([HISTORY]);
		expect(meter()).toBeUndefined();
		expect(tickers).toHaveLength(0);

		commands.get("設定を開く")!();
		await settle();
		const labels = [...document.body.lastElementChild!.shadowRoot!.querySelectorAll("label:has(input[type=checkbox])")];
		expect(labels.map(({textContent}) => textContent)).toEqual([
			"コンテスト中",
			"バーチャル参加中",
			"alice",
			"コンテスト中",
			"バーチャル参加中",
			"1/4",
			"半数",
			"3/4",
			"コンテストのページを操作していないときに出す",
		]);
		const turnOff = (index: number): void => {
			const input = labels[index]!.querySelector("input")!;
			input.checked = false;
			input.dispatchEvent(new Event("change"));
		};
		turnOff(1);
		turnOff(2);
		turnOff(3);
		turnOff(5);
		expect(stored).toMatchObject({
			settings: {favorites: {live: true, virtual: false}, peer: {live: false, virtual: true}, desktop: true, mutedStages: [1], muted: ["alice"]},
		});

		const [rating, gap] = document.body.lastElementChild!.shadowRoot!.querySelectorAll<HTMLInputElement>("input[type=text]");
		for (const [input, value] of [[rating, "1200"], [gap, "50"]] as const) {
			input!.value = value;
			input!.dispatchEvent(new Event("change"));
		}
		expect(stored).toMatchObject({settings: {muted: ["alice"], peerRating: 1200, peerGap: 50}});
		// 幅を空欄にすると、既定に戻る
		gap!.value = "";
		gap!.dispatchEvent(new Event("change"));
		expect(stored).toMatchObject({settings: {peerRating: 1200, peerGap: 100}});
		await settle();
		expect(count()).toBe("10/10人");
	});
});
