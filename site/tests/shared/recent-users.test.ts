import {expect, test} from "bun:test";
import {createRecentUsers, MemoryStorage} from "@cp-tools/shared/site";

test("履歴がまだ無ければ、データを保存してある人を最初の履歴にする", () => {
	const storage = new MemoryStorage();
	const recent = createRecentUsers(storage, {users: () => ["a", "b", "c"]});
	expect(recent.users()).toEqual(["a", "b", "c"]);
	recent.remove("B");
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

test("大文字と小文字だけが違う ID は1つにまとめ、保存した表記で出す", () => {
	const recent = createRecentUsers(new MemoryStorage(), {users: () => ["alice", "Bob"]});
	recent.add("BOB");
	expect(recent.users()).toEqual(["Bob", "alice"]);
});

test("消した後にもう一度入力すると、履歴に戻る", () => {
	const recent = createRecentUsers(new MemoryStorage(), {users: () => ["a", "b"]});
	recent.remove("a");
	recent.remove("b");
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
