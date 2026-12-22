import {describe, expect, test} from "bun:test";
import {sliceStandings} from "../src/standings";
import {MINUTE_MS, rawRow, rawStandings, TASKS} from "./fixtures";


describe("sliceStandings", () => {
	test("指定した人の AC だけを、ミリ秒の経過時間で取り出す", () => {
		const raw = rawStandings([rawRow("alice", [3, null], {penalty: 2}), rawRow("bob", [1])]);
		const {tasks, people, peers} = sliceStandings(raw, {names: ["alice", "carol"], peerRange: null});
		expect(tasks).toEqual([...TASKS]);
		expect(people).toEqual([{name: "alice", submitted: true, solved: {abc350_a: {elapsedMs: 3 * MINUTE_MS, penalty: 2}}}]);
		expect(peers).toEqual([]);
	});

	test("提出していない人とチームを見分ける", () => {
		const raw = rawStandings([rawRow("alice", []), rawRow("team", [1], {team: true})]);
		const {people} = sliceStandings(raw, {names: ["alice", "team"], peerRange: null});
		expect(people).toEqual([{name: "alice", submitted: false, solved: {}}]);
	});

	test("レートが範囲に入る人を選び、参加回数の少ない人と提出していない人は除く", () => {
		const raw = rawStandings([
			rawRow("below", [1], {rating: 1099}),
			rawRow("lowest", [1], {rating: 1100}),
			rawRow("highest", [1], {rating: 1300}),
			rawRow("above", [1], {rating: 1301}),
			rawRow("beginner", [1], {competitions: 9}),
			rawRow("absent", []),
			rawRow("unrated", [1], {rating: 0}),
		]);
		const namesIn = (rating: number, gap: number): string[] => {
			return sliceStandings(raw, {names: [], peerRange: {rating, gap}}).peers.map(({name}) => name);
		};
		expect(namesIn(1200, 100)).toEqual(["lowest", "highest"]);
		expect(namesIn(1200, 101)).toEqual(["below", "lowest", "highest", "above"]);
		// レートの無い人は、範囲が 0 を含んでも選ばない
		expect(namesIn(100, 200)).toEqual([]);
	});

	test("別スレッドで動かすため、関数の文字列だけで動く", () => {
		const raw = rawStandings([rawRow("alice", [3])]);
		const query = {names: ["alice"], peerRange: {rating: 1200, gap: 100}};
		const isolated = new Function(`return ${sliceStandings.toString()}`)() as typeof sliceStandings;
		expect(isolated(raw, query)).toEqual(sliceStandings(raw, query));
	});
});
