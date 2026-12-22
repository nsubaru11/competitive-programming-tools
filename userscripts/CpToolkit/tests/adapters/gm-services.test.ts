import {afterEach, describe, expect, test} from "bun:test";
import {GmHttpClient} from "@adapters/userscript/gm-services";
import {RequestStoppedError} from "@application/ports/services";

type Details = Parameters<typeof GM_xmlhttpRequest>[0];

/** 送った要求を記録し、応答を手で返す代役。 */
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
		press: () => listeners.forEach((listener) => listener()),
	};
}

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
