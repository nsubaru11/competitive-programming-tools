import {afterEach, describe, expect, test} from "bun:test";
import type {SubmissionResult} from "@application/submission/result-source";
import type {SiteNotice} from "@application/submission/site-notice";
import type {Notification} from "@application/ports/services";
import {notificationDesign} from "@features/result-notifier/design";
import {resultNotifier} from "@features/result-notifier/index";
import {isFeatureEnabled, createDefaultSettings} from "@domain/settings/settings";
import {createFakeServices} from "../support/fakes";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const result: SubmissionResult = {verdict: "AC", title: "A - Square", metrics: ["15 ms", "2 KiB"], url: "https://codeforces.com/contest/1/submission/9"};
const toast = () => document.body.lastElementChild?.shadowRoot?.querySelector<HTMLElement>(".toast");

/** サイトの通知を1件出せる代役を渡して、機能を動かす。 */
async function start(options?: unknown) {
	const sent: Notification[] = [];
	let emit: (notice: SiteNotice) => void = () => undefined;
	let replaces: () => boolean = () => false;
	const stop = await notificationDesign.run(options, createFakeServices({
		notifier: {notify: (notification) => sent.push(notification)},
		siteNotice: () => ({
			watch: (found, hides) => {
				emit = found;
				replaces = hides;
				return () => undefined;
			},
		}),
	}));
	return {
		sent,
		stop: stop!,
		replaces: () => replaces(),
		emit: (value: SubmissionResult) => emit({summary: value, detail: Promise.resolve(value)}),
		emitNotice: (notice: SiteNotice) => emit(notice),
	};
}

afterEach(() => {
	document.hasFocus = () => true;
});

describe("notificationDesign", () => {
	test("サイトの通知の内容を、選んだデザインと大きさで出す", async () => {
		document.hasFocus = () => true;
		const {emit, sent} = await start({design: "band", size: "large"});
		emit(result);
		await flush();
		expect(toast()?.dataset.design).toBe("band");
		expect(toast()?.dataset.size).toBe("large");
		expect(toast()?.querySelector(".toast-title")?.textContent).toBe("A - Square");
		expect(sent).toHaveLength(0);
	});

	test("通知の文だけで先に出し、詳しい結果が読めたら同じ通知を書き換えて、デスクトップ通知はその後に出す", async () => {
		document.hasFocus = () => false;
		const {emitNotice, sent} = await start();
		const {promise: detail, resolve} = Promise.withResolvers<SubmissionResult>();
		emitNotice({summary: {verdict: "AC", title: "Accepted", metrics: [], url: "https://codeforces.com/submissions/me"}, detail});
		await flush();
		const shown = toast();
		expect(shown?.querySelector(".toast-title")?.textContent).toBe("Accepted");
		expect(sent).toHaveLength(0);

		resolve(result);
		await flush();
		expect(toast()).toBe(shown);
		expect(shown?.querySelector(".toast-title a")?.getAttribute("href")).toBe(result.url);
		expect(shown?.querySelector(".toast-title")?.textContent).toBe("A - Square");
		expect(shown?.querySelector(".toast-detail")?.textContent).toBe("15 ms ・ 2 KiB");
		expect(sent.map(({title}) => title)).toEqual(["AC: A - Square"]);
	});

	test("位置を「サイトの通知のまま」にすると、サイトの通知を隠さず、画面内の通知も出さない", async () => {
		const {replaces, emit} = await start({notification: "off"});
		const before = document.body.lastElementChild;
		emit(result);
		await flush();
		expect(replaces()).toBe(false);
		expect(document.body.lastElementChild).toBe(before);
		expect((await start({notification: "top-right"})).replaces()).toBe(true);
	});

	test("離席中はデスクトップにも通知し、止めた後は出さない", async () => {
		document.hasFocus = () => false;
		const {emit, sent, stop} = await start({notification: "off"});
		emit(result);
		await flush();
		expect(sent.map(({title}) => title)).toEqual(["AC: A - Square"]);
		stop();
		emit(result);
		await flush();
		expect(sent).toHaveLength(1);
	});

	test("通知を置き換える機能は既定で OFF、足す機能は AtCoder だけ既定で ON", () => {
		const enabled = (site: string, {id, defaultEnabled}: {id: string; defaultEnabled: Parameters<typeof isFeatureEnabled>[3]}) => {
			return isFeatureEnabled(createDefaultSettings(), id, site, defaultEnabled);
		};
		expect(["codeforces", "yukicoder"].map((site) => enabled(site, notificationDesign))).toEqual([false, false]);
		expect(["atcoder", "aoj", "libraryChecker"].map((site) => enabled(site, resultNotifier))).toEqual([true, false, false]);
	});
});
