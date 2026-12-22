import {expect, test} from "bun:test";
import {MemoryStorage} from "../../apps/solve-times/adapters/storage";
import {createUserStore} from "../../apps/solve-times/adapters/user-store";
import type {UserRecords} from "../../apps/solve-times/domain/record";

const records = (user: string, fetchedAt: number): UserRecords => ({
	user,
	fetchedAt,
	readUntil: fetchedAt - 100,
	records: [
		{id: "abc300", start: 1000, end: 7000, rated: true, solves: [{letter: "A", elapsed: 76, wrong: 0}, {letter: "B", elapsed: 500, wrong: 2}]},
		{id: "awc0001", start: 9000, end: 9900, rated: false, solves: []},
	],
});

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

test("保存した記録を、ID の大文字と小文字を区別せずに取り出す", () => {
	const storage = new MemoryStorage();
	createUserStore(storage, 0).set(records("Someone", 500));
	expect(createUserStore(storage, 0).get("sOMEONE")).toEqual(records("Someone", 500));
	expect(createUserStore(storage, 0).get("another")).toBeNull();
});

test("保存してあるユーザーを、最近取得した順に並べる", () => {
	const store = createUserStore(new MemoryStorage(), 0);
	for (const [user, fetchedAt] of [["a", 200], ["b", 300], ["c", 100]] as const) store.set(records(user, fetchedAt));
	expect(store.users()).toEqual(["b", "a", "c"]);
});

test("日程のデータの番号が変わったら、前の記録だけを捨てる", () => {
	const storage = new MemoryStorage();
	storage.setItem("another-tool:1", "keep");
	createUserStore(storage, 0).set(records("someone", 500));
	expect(createUserStore(storage, 1).get("someone")).toBeNull();
	expect(storage.length).toBe(1);
	expect(storage.getItem("another-tool:1")).toBe("keep");
});

test("読めない記録は捨てる", () => {
	const storage = new MemoryStorage();
	const store = createUserStore(storage, 0);
	store.set(records("someone", 500));
	storage.setItem(storage.key(0)!, "{");
	expect(store.get("someone")).toBeNull();
	expect(storage.length).toBe(0);
});

test("保存領域が足りなければ、取得の古いユーザーから消す", () => {
	const size = JSON.stringify(records("a", 100)).length;
	const store = createUserStore(new SmallStorage(size), 0);
	for (const [user, fetchedAt] of [["a", 100], ["b", 200], ["c", 300], ["d", 400], ["e", 500]] as const) store.set(records(user, fetchedAt));
	const users = store.users();
	expect(users.length).toBeWithin(1, 5);
	expect(users).toEqual(["e", "d", "c", "b", "a"].slice(0, users.length));
});

test("1人分も入らなければ、保存を諦める", () => {
	const store = createUserStore(new SmallStorage(10), 0);
	store.set(records("someone", 500));
	expect(store.users()).toEqual([]);
});
