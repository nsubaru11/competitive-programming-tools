import {afterEach, describe, expect, test} from "bun:test";
import {errorText} from "@cp-tools/shared";
import {cannotRetry} from "@application/ports/request-failure";
import {RequestStoppedError} from "@application/ports/services";
import {GmHttpClient, GmNotifier} from "@adapters/userscript/gm-services";

type Details = Parameters<typeof GM_xmlhttpRequest>[0];

/** 送ったリクエストを記録し、応答を手で返す代役。 */
function installRequest() {
	const sent: Details[] = [];
	let aborted = 0;
	Object.assign(globalThis, {
		GM_xmlhttpRequest: (details: Details) => {
			sent.push(details);
			return {abort: () => void aborted++};
		},
	});
	const respond = (status: number, responseText: string) => sent.at(-1)!.onload!.call(undefined as never, {status, responseText} as never);
	return {sent, respond, aborted: () => aborted};
}

/** 中止のボタンの代役。登録中の受け手の数も数える。 */
function stopButton() {
	const listeners = new Set<() => void>();
	return {
		listeners,
		onStop: (listener: () => void) => {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		press: () => listeners.forEach(listener => listener()),
	};
}

describe("GmNotifier", () => {
	const PageImage = globalThis.Image;

	afterEach(() => {
		globalThis.Image = PageImage;
		Reflect.deleteProperty(globalThis, "GM_notification");
	});

	test("画像を作れなくても、通知を出す", async () => {
		globalThis.Image = class {
			onerror?: () => void;

			set src(_: string) {
				this.onerror?.();
			}
		} as unknown as typeof Image;
		const notified = Promise.withResolvers<object>();
		Object.assign(globalThis, {GM_notification: notified.resolve});
		new GmNotifier().notify({title: "AC: A", text: "12 ms", badge: {text: "AC", color: "#5cb85c"}, tag: "x"});
		expect(await notified.promise).toEqual({title: "AC: A", text: "12 ms", timeout: 10_000, tag: "x"});
	});
});

describe("GmHttpClient", () => {
	afterEach(() => {
		Reflect.deleteProperty(globalThis, "GM_xmlhttpRequest");
	});

	test("中止したら通信を切り、中止を表す例外で終わる", async () => {
		const request = installRequest();
		const stop = stopButton();
		const sending = new GmHttpClient().send({url: "http://localhost:8080", onStop: stop.onStop}).catch((error: unknown) => error);
		stop.press();
		expect(await sending).toBeInstanceOf(RequestStoppedError);
		expect(request.aborted()).toBe(1);
		expect(stop.listeners.size).toBe(0);
	});

	test("タイムアウトは、送り直さない失敗として区別できる", async () => {
		const request = installRequest();
		const sending = new GmHttpClient().send({url: "http://localhost:8080"}).catch((error: unknown) => error);
		request.sent.at(-1)!.ontimeout!.call(undefined as never);
		const error = await sending;
		expect(errorText(error)).toBe("Request timed out: http://localhost:8080");
		expect(cannotRetry(error)).toBe(true);
	});

	test("応答が届いたら、あとの中止では通信を切らない", async () => {
		const request = installRequest();
		const stop = stopButton();
		const sending = new GmHttpClient().send({url: "http://localhost:8080", onStop: stop.onStop});
		request.respond(200, "{}");
		expect(await sending).toEqual({status: 200, text: "{}"});
		stop.press();
		expect(request.aborted()).toBe(0);
		expect(stop.listeners.size).toBe(0);
	});
});
