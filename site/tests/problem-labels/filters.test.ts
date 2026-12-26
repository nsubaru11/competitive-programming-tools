import {afterEach, beforeEach, expect, test} from "bun:test";
import {GlobalRegistrator} from "@happy-dom/global-registrator";
import type {Series} from "../../apps/problem-labels/domain/contest";
import {createFilters} from "../../apps/problem-labels/ui/filters";
import {ABC_ONLY, SERIES} from "./sample-data";

beforeEach(() => GlobalRegistrator.register());
afterEach(() => GlobalRegistrator.unregister());

/** 最初の回の欄に value を入れたときに、変わる条件。 */
function changesBy(series: readonly Series[], value: string): unknown {
	let changes: unknown;
	const {element} = createFilters({series, letters: [], rounds: new Map([["abc", {first: 1, last: 300}]]), labeled: new Map()}, next => {
		changes = next;
	});
	const input = element.querySelector<HTMLInputElement>(".range input")!;
	input.value = value;
	input.dispatchEvent(new Event("input"));
	return changes;
}

test("種類が1つの間は、回の範囲と一緒に、種類も条件に入れる", () => {
	expect(changesBy(ABC_ONLY, "200")).toEqual({first: 200, last: null, contests: ["abc"]});
	expect(changesBy(ABC_ONLY, "")).toEqual({first: null, last: null, contests: []});
});

test("種類が2つ以上あれば、回の範囲を変えても、選んだ種類は変えない", () => {
	expect(changesBy(SERIES, "200")).toEqual({first: 200, last: null});
});
