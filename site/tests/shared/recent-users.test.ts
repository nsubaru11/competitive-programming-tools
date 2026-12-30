import {expect, test} from "bun:test";
import {createRecentUsers, MemoryStorage} from "@cp-tools/shared/site";

test("履歴がまだ無ければ、データを保存してある人を最初の履歴にする", () => {
	const storage = new MemoryStorage();
	const recent = createRecentUsers(storage, {users: () => ["a", "b", "c"]});
	expect(recent.users()).toEqual(["a", "b", "c"]);
	recent.remove("b");
	expect(createRecentUsers(storage, {users: () => ["a", "b", "c"]}).users()).toEqual(["a", "c"]);
});

test("URL から開くなどして、入力せずに保存した人は出さない", () => {
	const saved: string[] = [];
	const recent = createRecentUsers(new MemoryStorage(), {users: () => saved});
	saved.push("linked");
	expect(recent.users()).toEqual([]);
});

test("入力した ID を先頭に置く", () => {
	const recent = createRecentUsers(new MemoryStorage(), {users: () => ["a", "b"]});
	recent.add("b");
	expect(recent.users()).toEqual(["b", "a"]);
});

test("すべて消した後は、もう一度入力した ID だけを出す", () => {
	const recent = createRecentUsers(new MemoryStorage(), {users: () => ["a", "b"]});
	recent.clear();
	expect(recent.users()).toEqual([]);
	recent.add("a");
	expect(recent.users()).toEqual(["a"]);
});

test("データを保存していない ID は、保存するまで出さない", () => {
	const saved = ["a"];
	const recent = createRecentUsers(new MemoryStorage(), {users: () => saved});
	recent.add("new");
	expect(recent.users()).toEqual(["a"]);
	saved.push("new");
	expect(recent.users()).toEqual(["new", "a"]);
});
