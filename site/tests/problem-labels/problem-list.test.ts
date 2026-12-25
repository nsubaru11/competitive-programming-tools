import {expect, test} from "bun:test";
import {mergeProblems} from "../../apps/problem-labels/domain/problem-list";
import {problemOf, solution} from "./sample-data";

const pair = (contest: string, id: string, letter: string) => ({contest_id: contest, problem_id: id, problem_index: letter});

test("題名と難易度を直し、新しい問題を足し、付けたラベルは残す", () => {
	const labelled = problemOf("300 F", {title: "Old", difficulty: 100, solutions: [solution(["lca"], 1)]});
	const merged = mergeProblems([labelled], {
		pairs: [pair("abc301", "abc301_a", "A"), pair("abc300", "abc300_f", "F"), pair("abc300", "abc300_a", "A"), pair("arc100", "arc100_a", "C")],
		names: [{id: "abc300_a", name: "First"}, {id: "abc300_f", name: "New"}, {id: "abc301_a", name: "Next"}],
		models: {abc300_a: {difficulty: -400}, abc300_f: {difficulty: 1500}, abc301_a: {}},
	});
	expect(merged.map(({id, title, difficulty}) => [id, title, difficulty])).toEqual([["abc300_a", "First", 54], ["abc300_f", "New", 1500], ["abc301_a", "Next", null]]);
	expect(merged[1]!.solutions).toEqual(labelled.solutions);
});
