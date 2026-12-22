import {beforeEach, describe, expect, test} from "bun:test";
import {changeSettings, loadSettings, parseRating, Records} from "../src/storage";

const DEFAULTS = {favorites: {live: true, virtual: true}, peer: {live: true, virtual: true}, desktop: true, peerRating: null, peerGap: 100, mutedStages: [], muted: []};
const stored = new Map<string, unknown>();

Object.assign(globalThis, {
	GM_getValue: (key: string, fallback: unknown) => stored.get(key) ?? fallback,
	GM_setValue: (key: string, value: unknown) => void stored.set(key, value),
});

beforeEach(() => stored.clear());

describe("設定", () => {
	test("保存値が無いときと形が違うときは、既定値にする", () => {
		expect(loadSettings()).toEqual(DEFAULTS);
		stored.set("settings", {favorites: "no", peer: {live: 0}, peerRating: -5, peerGap: 0, mutedStages: [4, "1"], muted: "alice"});
		expect(loadSettings()).toEqual(DEFAULTS);
	});

	test("一部だけを変え、ほかの値は残す", () => {
		changeSettings(() => ({peer: {live: false, virtual: true}, peerRating: 1200, peerGap: 50}));
		changeSettings(({muted}) => ({muted: [...muted, "alice"], mutedStages: [1]}));
		expect(loadSettings()).toEqual({...DEFAULTS, peer: {live: false, virtual: true}, peerRating: 1200, peerGap: 50, mutedStages: [1], muted: ["alice"]});
	});
});

describe("parseRating", () => {
	test("空欄は null にし、範囲の外と数字でない文字は受け付けない", () => {
		expect(parseRating(" ")).toBeNull();
		expect(parseRating("1200")).toBe(1200);
		for (const text of ["0", "4001", "12.5", "abc"]) expect(parseRating(text)).toBeUndefined();
	});
});

describe("Records", () => {
	test("サイトの値と重ならないキーに保存する", () => {
		const records = new Records<number>("leases", 1000);
		expect(records.get("abc350")).toBeUndefined();
		records.set("abc350", 1, 0);
		expect(records.get("abc350")).toBe(1);
		expect(localStorage.getItem("leases")).toBeNull();
	});

	test("期限を過ぎた記録は、次に書くときに捨てる", () => {
		const records = new Records<number>("sessions", 1000);
		records.set("old", 1, 0);
		records.set("new", 2, 1000);
		expect(records.get("old")).toBeUndefined();
		expect(records.get("new")).toBe(2);
	});

	test("保存値が壊れていれば、無いものとして扱う", () => {
		localStorage.setItem("atcoder-rival-ac-notifier:sessions", "{broken");
		expect(new Records("sessions", 1000).get("abc350")).toBeUndefined();
	});
});
