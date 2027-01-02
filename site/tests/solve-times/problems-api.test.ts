import {afterEach, expect, mock, spyOn, test} from "bun:test";
import {createProblemsApi} from "../../apps/solve-times/adapters/problems-api";
import {createProblemsReader, PROBLEMS_DISCONNECTED} from "@cp-tools/shared/site";

const {signal} = new AbortController();

/** 通信の代わりに respond の結果を返し、送った URL と時刻を記録する。 */
function stubFetch(respond: () => Response | Promise<Response>): readonly {readonly url: string; readonly time: number}[] {
	const requests: {url: string; time: number}[] = [];
	const fake = async (url: string | URL | Request, init?: RequestInit): Promise<Response> => {
		init?.signal?.throwIfAborted();
		requests.push({url: String(url), time: performance.now()});
		return respond();
	};
	spyOn(globalThis, "fetch").mockImplementation(fake as typeof fetch);
	return requests;
}

afterEach(() => {
	mock.restore();
});

test("成績から、コンテストの ID、時刻、Rated かどうかを読む", async () => {
	const requests = stubFetch(() => Response.json([
		{ContestScreenName: "abc300.contest.atcoder.jp", StartTime: "2023-04-29T21:00:00+09:00", EndTime: "2023-04-29T22:40:00+09:00", IsRated: true, Place: 1},
	]));
	expect(await createProblemsApi(0).attended("someone", signal)).toEqual([{id: "abc300", start: 1682769600, end: 1682775600, rated: true}]);
	expect(requests.map(({url}) => url)).toEqual(["https://kenkoooo.com/atcoder/proxy/users/someone/history/json"]);
});

test("提出が上限の件数に届いたら、続きがあるとみなす", async () => {
	let count = 500;
	const requests = stubFetch(() => Response.json(Array.from({length: count}, (_, id) => ({id}))));
	const api = createProblemsApi(0);
	expect(await api.submissions("someone", 1000, signal)).toMatchObject({isLast: false});
	count = 499;
	expect(await api.submissions("someone", 2000, signal)).toMatchObject({isLast: true});
	expect(requests.map(({url}) => url)).toEqual([1000, 2000].map(from => `https://kenkoooo.com/atcoder/atcoder-api/v3/user/submissions?user=someone&from_second=${from}`));
});

test("リクエストは、前の応答が届いてから間隔を空けて1つずつ送る", async () => {
	const finished: number[] = [];
	const requests = stubFetch(async () => {
		await Bun.sleep(30);
		finished.push(performance.now());
		return finished.length === 1 ? new Response("", {status: 503}) : Response.json([]);
	});
	const api = createProblemsApi(50);
	const results = await Promise.allSettled([api.attended("someone", signal), api.submissions("someone", 0, signal), api.submissions("someone", 1, signal)]);
	// 失敗した後も、間隔を空けて次を送る
	expect(results.map(({status}) => status)).toEqual(["rejected", "fulfilled", "fulfilled"]);
	expect(requests[1]!.time - finished[0]!).toBeGreaterThanOrEqual(49);
	expect(requests[2]!.time - finished[1]!).toBeGreaterThanOrEqual(49);
});

test("やめた取得のリクエストは送らず、次の取得はそのまま続ける", async () => {
	const requests = stubFetch(() => Response.json([]));
	const api = createProblemsApi(0);
	const controller = new AbortController();
	controller.abort();
	await expect(api.attended("someone", controller.signal)).rejects.toThrow();
	await api.attended("another", signal);
	expect(requests.map(({url}) => url)).toEqual(["https://kenkoooo.com/atcoder/proxy/users/another/history/json"]);
});

test("読めなかった理由と、もう一度試すと直ることがあるかを伝える", async () => {
	const failure = async (respond: () => Response): Promise<unknown> => {
		stubFetch(respond);
		return createProblemsApi(0).attended("someone", signal).catch((error: unknown) => error);
	};
	expect(await failure(() => {
		throw new TypeError("Failed to fetch");
	})).toMatchObject({kind: "external", code: PROBLEMS_DISCONNECTED, retryable: true, message: "Could not connect to AtCoder Problems: Failed to fetch"});
	for (const status of [429, 500, 503]) {
		expect(await failure(() => new Response("", {status}))).toMatchObject({kind: "external", code: undefined, retryable: true, message: `AtCoder Problems responded with ${status}`});
	}
	expect(await failure(() => new Response("", {status: 404}))).toMatchObject({kind: "external", retryable: false});
	for (const body of ['{"message":"error"}', "<html></html>"]) {
		expect(await failure(() => new Response(body))).toMatchObject({kind: "external", retryable: false, message: "AtCoder Problems returned an unexpected response"});
	}
});

/** タブごとに独立した読取器に、同じ名前のロックと保存領域だけを共有させる。 */
function shareTabs(): () => void {
	const locks = Object.getOwnPropertyDescriptor(navigator, "locks");
	const storage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
	const tails = new Map<string, Promise<unknown>>();
	const values = new Map<string, string>();
	const request = (name: string, _options: LockOptions, task: () => Promise<unknown>): Promise<unknown> => {
		const result = (tails.get(name) ?? Promise.resolve()).then(task);
		tails.set(name, result.catch(() => undefined));
		return result;
	};
	Object.defineProperty(navigator, "locks", {value: {request}, configurable: true});
	Object.defineProperty(globalThis, "localStorage", {
		value: {
			getItem: (key: string) => values.get(key) ?? null,
			setItem: (key: string, value: string) => values.set(key, value),
		}, configurable: true
	});
	return () => {
		if (locks) Object.defineProperty(navigator, "locks", locks);
		else Reflect.deleteProperty(navigator, "locks");
		if (storage) Object.defineProperty(globalThis, "localStorage", storage);
		else Reflect.deleteProperty(globalThis, "localStorage");
	};
}

test("両画面で同時に取得し、ページ送りや再試行をしても応答から次の送信まで1100ミリ秒以上空ける", async () => {
	const restore = shareTabs();
	try {
		const atlas = createProblemsReader();
		const times = createProblemsApi();
		const starts: number[] = [];
		const ends: number[] = [];
		stubFetch(async () => {
			starts.push(Date.now());
			await Bun.sleep(10);
			ends.push(Date.now());
			if (ends.length === 1) return Response.json(Array.from({length: 500}, (_, id) => ({id})));
			if (ends.length === 2) throw new TypeError("Disconnected");
			return Response.json([]);
		});
		const [first, second] = await Promise.allSettled([atlas.submissions("a", 0, signal), times.attended("b", signal)]);
		expect(first).toMatchObject({status: "fulfilled", value: {isLast: false}});
		expect(second.status).toBe("rejected");
		await Promise.all([atlas.submissions("a", 500, signal), times.attended("b", signal)]);
		expect(starts).toHaveLength(4);
		for (let i = 1; i < starts.length; i++) expect(starts[i]! - ends[i - 1]!).toBeGreaterThanOrEqual(1100);
	} finally {
		restore();
	}
});

test("先行タブの終了後も Retry-After を守り、待機中の中止では送信せず次のタブが再開する", async () => {
	const restore = shareTabs();
	try {
		const requests = stubFetch(() => requests.length === 1
			? new Response("", {status: 429, headers: {"Retry-After": "1"}})
			: Response.json([]));
		await expect(createProblemsReader(20).submissions("a", 0, signal)).rejects.toThrow();
		const controller = new AbortController();
		const canceled = createProblemsApi(20).attended("b", controller.signal);
		await Bun.sleep(10);
		controller.abort();
		await expect(canceled).rejects.toThrow();
		expect(requests).toHaveLength(1);
		await createProblemsReader(20).submissions("c", 0, signal);
		expect(requests).toHaveLength(2);
		expect(requests[1]!.time - requests[0]!.time).toBeGreaterThanOrEqual(999);
	} finally {
		restore();
	}
});
