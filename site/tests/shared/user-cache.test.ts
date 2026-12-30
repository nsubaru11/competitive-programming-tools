import {expect, test} from "bun:test";
import {createUserCache, MemoryStorage, type UserCache} from "@cp-tools/shared/site";

type Data = {readonly user: string; readonly until: number; readonly items: readonly string[]};
const dataOf = (user: string, until: number): Data => ({user, until, items: ["first", "second"]});
const createCache = (storage: Storage, format = 1): UserCache<Data> => createUserCache<Data, string>(storage, {name: "tool", format, pack: ({items}) => items.join(), unpack: (head, items) => ({...head, items: items.split(",")})});

/** 決まった文字数までしか保存できない領域。 */
class SmallStorage extends MemoryStorage {
	readonly #limit: number;

	constructor(limit: number) {
		super();
		this.#limit = limit;
	}

	override setItem(key: string, value: string): void {
		const others = Array.from({length: this.length}, (_, i) => this.key(i)!).filter(other => other !== key);
		if (others.reduce((sum, other) => sum + this.getItem(other)!.length, value.length) > this.#limit) throw new Error("The quota has been exceeded.");
		super.setItem(key, value);
	}
}

test("ID の大文字と小文字も合っているときだけ取り出し、違う表記で保存し直すと入れ替える", () => {
	const storage = new MemoryStorage();
	createCache(storage).set(dataOf("Someone", 500));
	expect(createCache(storage).get("Someone")).toEqual(dataOf("Someone", 500));
	expect(createCache(storage).get("someone")).toBeNull();
	expect(createCache(storage).get("another")).toBeNull();
	createCache(storage).set(dataOf("someone", 600));
	expect(createCache(storage).users()).toEqual(["someone"]);
});

test("保存してあるユーザーを、データの新しい順に並べる", () => {
	const cache = createCache(new MemoryStorage());
	for (const [user, until] of [["a", 200], ["b", 300], ["c", 100]] as const) cache.set(dataOf(user, until));
	expect(cache.users()).toEqual(["b", "a", "c"]);
});

test("形の番号が変わったら、前のデータだけを捨てる", () => {
	const storage = new MemoryStorage();
	storage.setItem("another-tool:1", "keep");
	createCache(storage).set(dataOf("someone", 500));
	expect(createCache(storage, 2).get("someone")).toBeNull();
	expect(storage.length).toBe(1);
	expect(storage.getItem("another-tool:1")).toBe("keep");
});

test("読めないデータは捨てる", () => {
	const storage = new MemoryStorage();
	const cache = createCache(storage);
	cache.set(dataOf("someone", 500));
	storage.setItem(storage.key(0)!, "{");
	expect(cache.get("someone")).toBeNull();
	expect(storage.length).toBe(0);
});

test("保存領域が足りなければ、データの古いユーザーから消す", () => {
	const cache = createCache(new SmallStorage(70));
	for (const [user, until] of [["a", 100], ["b", 200], ["c", 300], ["d", 400], ["e", 500]] as const) cache.set(dataOf(user, until));
	expect(cache.users()).toEqual(["e", "d"]);
});

test("1人分も入らなければ、保存を諦める", () => {
	const cache = createCache(new SmallStorage(10));
	cache.set(dataOf("someone", 500));
	expect(cache.users()).toEqual([]);
});
