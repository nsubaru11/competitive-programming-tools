import {expect, test} from "bun:test";
import {mergeProblems} from "../../apps/problem-atlas/domain/problem-list";
import {ABC_ONLY, problemOf, SERIES, solution} from "./sample-data";

const pair = (contest: string, id: string, letter: string) => ({contest_id: contest, problem_id: id, problem_index: letter});

test("題名と難易度を直し、新しい問題を足し、付けたラベルは残す", () => {
	const labelled = problemOf("300 F", {title: "Old", difficulty: 100, solutions: [solution(["lca"], 1)]});
	const merged = mergeProblems([labelled], ABC_ONLY, {
		contests: [{id: "abc300", start_epoch_second: 1}, {id: "abc301", start_epoch_second: 2}],
		pairs: [pair("abc301", "abc301_a", "A"), pair("abc300", "abc300_f", "F"), pair("abc300", "abc300_a", "A"), pair("arc100", "arc100_a", "C")],
		names: [{id: "abc300_a", name: "First"}, {id: "abc300_f", name: "New"}, {id: "abc301_a", name: "Next"}],
		models: {abc300_a: {difficulty: -400}, abc300_f: {difficulty: 1500}, abc301_a: {}},
	});
	expect(merged.map(({id, title, difficulty}) => [id, title, difficulty])).toEqual([["abc300_a", "First", 54], ["abc300_f", "New", 1500], ["abc301_a", "Next", null]]);
	expect(merged[1]!.solutions).toEqual(labelled.solutions);
});

test("対応範囲を広げると、開催の順に足し、共通の問題は1つにまとめる", () => {
	const labelled = problemOf("042 C", {id: "arc058_a", solutions: [solution(["lca"], 1)]});
	const list = {
		contests: [{id: "arc059", start_epoch_second: 3}, {id: "arc058", start_epoch_second: 2}, {id: "abc042", start_epoch_second: 2}, {id: "dp", start_epoch_second: 4}],
		pairs: [pair("dp", "dp_a", "A"), pair("arc059", "arc059_a", "C"), pair("arc058", "arc058_c", "E"), pair("arc058", "arc058_a", "C"), pair("abc042", "arc058_a", "C"), pair("abc042", "abc042_a", "A")],
		names: ["dp_a", "arc059_a", "arc058_c", "arc058_a", "abc042_a"].map(id => ({id, name: id})),
		models: {},
	};
	const merged = mergeProblems([labelled], SERIES, list);
	expect(merged.map(({contest, id}) => `${contest} ${id}`)).toEqual(["abc042 abc042_a", "abc042 arc058_a", "arc058 arc058_c", "arc059 arc059_a", "dp dp_a"]);
	expect(merged[1]).toEqual({...labelled, title: "arc058_a", also: [{contest: "arc058", letter: "C"}]});
	expect(merged.filter(({also}) => also)).toHaveLength(1);
});

test("対応範囲を狭めると、外れた問題を除き、共通の問題は残ったコンテストの問題にする", () => {
	const shared = problemOf("042 C", {id: "arc058_a", also: [{contest: "arc058", letter: "C"}], solutions: [solution(["lca"], 1)]});
	const merged = mergeProblems([problemOf("042 A"), shared], SERIES.slice(1), {
		contests: [{id: "arc058", start_epoch_second: 2}],
		pairs: [pair("abc042", "abc042_a", "A"), pair("abc042", "arc058_a", "C"), pair("arc058", "arc058_a", "C")],
		names: [{id: "arc058_a", name: "Shared"}],
		models: {},
	});
	expect(merged).toEqual([problemOf("arc058 C", {id: "arc058_a", title: "Shared", solutions: shared.solutions})]);
});

test("共通の問題が、片方のコンテストの一覧から消えていれば止める", () => {
	const shared = problemOf("042 C", {id: "arc058_a", also: [{contest: "arc058", letter: "C"}]});
	const merge = (...pairs: readonly ReturnType<typeof pair>[]) => mergeProblems([shared], SERIES, {
		contests: [{id: "abc042", start_epoch_second: 2}, {id: "arc058", start_epoch_second: 2}],
		pairs,
		names: [{id: "arc058_a", name: "Title"}],
		models: {},
	});
	const [abc, arc] = [pair("abc042", "arc058_a", "C"), pair("arc058", "arc058_a", "C")];
	expect(merge(abc, arc)).toEqual([shared]);
	expect(() => merge(abc)).toThrow("arc058_a is not in the problem list as arc058 C");
	expect(() => merge(arc)).toThrow("arc058_a is not in the problem list as abc042 C");
});

test("一覧に無い問題があれば、付けたラベルを消さずに止める", () => {
	expect(() => mergeProblems([problemOf("300 F")], ABC_ONLY, {contests: [], pairs: [], names: [], models: {}})).toThrow("abc300_f is not in the problem list");
});
