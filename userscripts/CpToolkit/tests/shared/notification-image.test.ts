import {afterEach, beforeEach, describe, expect, jest, spyOn, test} from "bun:test";
import {createNotificationImage} from "@cp-tools/shared/notification-image";

describe("createNotificationImage", () => {
	const PageImage = globalThis.Image;
	const badge = {text: "AC", color: "#5cb85c"};
	const getContext = spyOn(HTMLCanvasElement.prototype, "getContext");
	const toDataURL = spyOn(HTMLCanvasElement.prototype, "toDataURL");
	/** 描いた順の記録。 */
	let calls: Array<readonly [string, ...unknown[]]> = [];
	let requested: string[] = [];

	/** アイコンの読み込みの代役。何も起こさなければ、読み込み中のまま止まる。 */
	function installImage(finish: (image: HTMLImageElement) => void): void {
		globalThis.Image = class {
			naturalWidth = 280;
			naturalHeight = 280;

			set src(url: string) {
				requested.push(url);
				finish(this as unknown as HTMLImageElement);
			}
		} as unknown as typeof Image;
	}

	const load = (image: HTMLImageElement) => void image.onload?.(new Event("load"));

	beforeEach(() => {
		calls = [];
		requested = [];
		history.replaceState(null, "", "/contests/abc1");
		const record = (name: string) => (...args: unknown[]) => void calls.push([name, ...args]);
		getContext.mockReturnValue({
			beginPath: record("beginPath"),
			roundRect: record("roundRect"),
			clip: record("clip"),
			fillRect: record("fillRect"),
			drawImage: record("drawImage"),
			fillText: record("fillText"),
			createLinearGradient: () => ({addColorStop: record("addColorStop")}),
			measureText: (text: string) => ({width: text.length * 60, actualBoundingBoxAscent: 50, actualBoundingBoxDescent: 0}),
		} as never);
		toDataURL.mockReturnValue("data:image/png;base64,AA==");
	});

	afterEach(() => {
		globalThis.Image = PageImage;
		getContext.mockReset();
		toDataURL.mockReset();
		jest.useRealTimers();
	});

	const drawn = (name: string) => calls.filter(([called]) => called === name);

	test("同じサイトのアイコンの紋章と、判定の帯を描く", async () => {
		installImage(load);
		expect(await createNotificationImage(badge)).toBe("data:image/png;base64,AA==");
		expect(requested).toEqual(["https://atcoder.jp/favicon.ico"]);
		// 280x280 のうち、下の「AtCoder」の文字は使わない
		expect(drawn("drawImage")[0]?.slice(2, 6)).toEqual([0, 0, 280, 216]);
		expect(drawn("addColorStop").map(([, , color]) => color)).toEqual(["#5cb85c", "#5cb85c", "#5cb85c"]);
		expect(drawn("fillText")[0]?.[1]).toBe("AC");
	});

	test("アイコンを読めなければ、色と文字だけで描く", async () => {
		installImage(image => void image.onerror?.(new Event("error")));
		expect(await createNotificationImage(badge)).toStartWith("data:image/png");
		expect(drawn("drawImage")).toEqual([]);
		expect(drawn("fillRect")).toEqual([["fillRect", 0, 0, 256, 256]]);
	});

	test("アイコンの読み込みを、1秒より長く待たない", async () => {
		jest.useFakeTimers();
		installImage(() => undefined);
		const image = createNotificationImage(badge);
		jest.advanceTimersByTime(1000);
		expect(await image).toStartWith("data:image/png");
		expect(drawn("drawImage")).toEqual([]);
	});

	test("アイコンを描いた画像を取り出せなければ、アイコンなしで描き直す", async () => {
		installImage(load);
		toDataURL.mockImplementationOnce(() => {
			throw new DOMException("tainted", "SecurityError");
		});
		expect(await createNotificationImage(badge)).toStartWith("data:image/png");
		expect(drawn("drawImage")).toHaveLength(1);
		expect(drawn("fillRect").at(-1)).toEqual(["fillRect", 0, 0, 256, 256]);
	});

	test("何も描けなければ、例外を出さずに undefined を返す", async () => {
		installImage(load);
		getContext.mockReturnValue(null);
		expect(await createNotificationImage(badge)).toBeUndefined();
	});
});
