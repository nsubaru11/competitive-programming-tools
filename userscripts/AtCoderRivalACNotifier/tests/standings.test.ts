import {describe, expect, test} from "bun:test";
import {sliceStandings} from "../src/standings";
import {MINUTE_MS, rawRow, rawStandings, TASKS} from "./fixtures";

describe("sliceStandings", () => {
	test("指定した人の AC だけを、ミリ秒の経過時間で取り出す", () => {
		const raw = rawStandings([rawRow("alice", [3, null], {penalty: 2}), rawRow("bob", [1])]);
		const {tasks, people, peers} = sliceStandings(raw, {names: ["alice", "carol"], peers: null});
		expect(tasks).toEqual([...TASKS]);
		expect(people).toEqual([{name: "alice", submitted: true, solved: {abc350_a: {elapsedMs: 3 * MINUTE_MS, penalty: 2}}}]);
		expect(peers).toEqual([]);
	});

	test("提出していない人とチームを見分ける", () => {
		const raw = rawStandings([rawRow("alice", []), rawRow("team", [1], {team: true})]);
		const {people} = sliceStandings(raw, {names: ["alice", "team"], peers: null});
		expect(people).toEqual([{name: "alice", submitted: false, solved: {}}]);
	});

	test("終わったコンテストでは、コンテスト前のレートが範囲に入る人を選び、提出していない人は除く", () => {
		const raw = rawStandings([
			rawRow("below", [1], {rating: 1099}),
			rawRow("lowest", [1], {rating: 1100, currentRating: 2000}),
			rawRow("highest", [1], {rating: 1300}),
			rawRow("above", [1], {rating: 1301}),
			rawRow("absent", []),
			rawRow("unrated", [1], {rating: 0, currentRating: 1200}),
		]);
		const namesIn = (rating: number, gap: number): string[] => {
			return sliceStandings(raw, {names: [], peers: {by: "formerRating", range: {rating, gap}}}).peers.map(({name}) => name);
		};
		expect(namesIn(1200, 100)).toEqual(["lowest", "highest"]);
		expect(namesIn(1200, 101)).toEqual(["below", "lowest", "highest", "above"]);
		// レートの無い人は、範囲が 0 を含んでも選ばない
		expect(namesIn(100, 200)).toEqual([]);
	});

	test("レートが確定するまでは、いまのレートで選び、レートの付かないコンテストでは選ばない", () => {
		const select = (rated: boolean) => {
			const rows = [rawRow("near", [1], {rating: 0, currentRating: 1200, rated}), rawRow("far", [1], {rating: 0, currentRating: 1400, rated})];
			return sliceStandings(rawStandings(rows, false), {names: [], peers: {by: "formerRating", range: {rating: 1200, gap: 100}}});
		};
		expect(select(true)).toMatchObject({rated: true, fixed: false, peers: [{name: "near"}]});
		expect(select(false)).toMatchObject({rated: false, peers: []});
	});

	test("開催中のコンテストでは、いまのレートが範囲に入る登録者を、提出していなくても選ぶ", () => {
		const raw = rawStandings([
			rawRow("submitted", [1], {rating: 0, currentRating: 1100}),
			rawRow("registered", [], {rating: 0, currentRating: 1300}),
			rawRow("above", [1], {rating: 0, currentRating: 1301}),
			rawRow("newcomer", [1], {rating: 0}),
		], false);
		const {peers} = sliceStandings(raw, {names: [], peers: {by: "currentRating", range: {rating: 1200, gap: 100}}});
		expect(peers.map(({name, submitted}) => [name, submitted])).toEqual([["submitted", true], ["registered", false]]);
	});

	test("前に選んだ人は、レートに関係なく選ぶ", () => {
		const raw = rawStandings([rawRow("alice", []), rawRow("bob", [1], {rating: 0}), rawRow("carol", [1])]);
		const {people, peers} = sliceStandings(raw, {names: ["alice"], peers: {by: "name", names: ["alice", "bob"]}});
		expect(people.map(({name}) => name)).toEqual(["alice"]);
		expect(peers.map(({name}) => name)).toEqual(["alice", "bob"]);
	});

	test("範囲に入る人が多すぎるときは、1000人を範囲の全体から均等に選ぶ", () => {
		const select = (count: number): readonly string[] => {
			const rows = Array.from({length: count}, (_, index) => rawRow(String(index), [1], {rating: index + 1}));
			return sliceStandings(rawStandings(rows.reverse()), {names: [], peers: {by: "formerRating", range: {rating: 1500, gap: 1500}}}).peers.map(({name}) => name);
		};
		expect(select(1000)).toHaveLength(1000);
		const thinned = select(2500);
		expect(thinned).toHaveLength(1000);
		expect([thinned[0], thinned[500], thinned.at(-1)]).toEqual(["0", "1250", "2498"]);
	});

	test("指定した人に、バーチャル参加中の人がいるかを調べる", () => {
		const raw = rawStandings([rawRow("alice", [1]), rawRow("bob", [], {virtualElapsed: 0}), {...rawRow("carol", [1]), Additional: null}]);
		const isOngoing = (...names: string[]): boolean => sliceStandings(raw, {names, peers: null}).ongoing;
		expect(isOngoing("alice", "carol")).toBe(false);
		expect(isOngoing("alice", "bob")).toBe(true);
	});

	test("別スレッドで動かすため、関数の文字列だけで動く", () => {
		const raw = rawStandings([rawRow("alice", [3])]);
		const query = {names: ["alice"], peers: {by: "formerRating", range: {rating: 1200, gap: 100}}} as const;
		const isolated = new Function(`return ${sliceStandings.toString()}`)() as typeof sliceStandings;
		expect(isolated(raw, query)).toEqual(sliceStandings(raw, query));
	});
});
