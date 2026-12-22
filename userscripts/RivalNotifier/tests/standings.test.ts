import {describe, expect, test} from "bun:test";
import {sliceStandings} from "../src/standings";
import {MINUTE_MS, rawRow, rawStandings, TASKS} from "./fixtures";

const NOBODY = {names: [], peerRating: null};

describe("sliceStandings", () => {
	test("指定した人の AC だけを、ミリ秒の経過時間で取り出す", () => {
		const raw = rawStandings([rawRow("alice", [3, null], {penalty: 2}), rawRow("bob", [1])]);
		const {tasks, people, peers} = sliceStandings(raw, {names: ["alice", "carol"], peerRating: null});
		expect(tasks).toEqual([...TASKS]);
		expect(people).toEqual([{name: "alice", submitted: true, solved: {abc350_a: {elapsedMs: 3 * MINUTE_MS, penalty: 2}}}]);
		expect(peers).toEqual([]);
	});

	test("提出していない人とチームを見分ける", () => {
		const raw = rawStandings([rawRow("alice", []), rawRow("team", [1], {team: true})]);
		const {people} = sliceStandings(raw, {names: ["alice", "team"], peerRating: null});
		expect(people).toEqual([{name: "alice", submitted: false, solved: {}}]);
	});

	test("レートの近い順に50人まで選ぶ", () => {
		const rows = Array.from({length: 80}, (_, index) => rawRow(`user${index}`, [1], {rating: 1200 + index}));
		const {peers} = sliceStandings(rawStandings(rows.reverse()), {...NOBODY, peerRating: 1200});
		expect(peers).toHaveLength(50);
		expect(peers[0]?.name).toBe("user0");
		expect(peers.at(-1)?.name).toBe("user49");
	});

	test("レートが離れた人、参加回数の少ない人、提出していない人は、近い参加者に入れない", () => {
		const raw = rawStandings([
			rawRow("near", [1], {rating: 1400}),
			rawRow("far", [1], {rating: 1401}),
			rawRow("beginner", [1], {competitions: 9}),
			rawRow("absent", []),
			rawRow("unrated", [1], {rating: 0}),
		]);
		expect(sliceStandings(raw, {...NOBODY, peerRating: 1200}).peers.map(({name}) => name)).toEqual(["near"]);
	});

	test("別スレッドで動かすため、関数の文字列だけで動く", () => {
		const raw = rawStandings([rawRow("alice", [3])]);
		const query = {names: ["alice"], peerRating: 1200};
		const isolated = new Function(`return ${sliceStandings.toString()}`)() as typeof sliceStandings;
		expect(isolated(raw, query)).toEqual(sliceStandings(raw, query));
	});
});
