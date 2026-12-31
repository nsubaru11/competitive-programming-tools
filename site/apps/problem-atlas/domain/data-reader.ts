import {contestOf, type Series} from "./contest";
import type {Label} from "./label";
import {compareLetters, placesOf, type Problem, type Solution} from "./problem";
import {isSiteId, siteOf} from "./site";

/** 画面が読むデータ。 */
export type LabelData = {
	/** 対応しているコンテストの種類。 */
	readonly series: readonly Series[];
	readonly labels: readonly Label[];
	/** 開催の古い順、同じコンテストの中では記号の順に並べた問題。 */
	readonly problems: readonly Problem[];
};

/** labels.yaml の1項目。 */
type LabelNode = {
	readonly name: string;
	readonly aliases?: readonly string[];
	/** ほかの親の id。 */
	readonly also?: readonly string[];
	/** 見出しだけに使い、解法には付けないラベル。 */
	readonly heading?: boolean;
	readonly children?: LabelNodes;
};
type LabelNodes = Readonly<Record<string, LabelNode>>;

const LABEL_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const NODE_FIELDS = new Set(["name", "aliases", "also", "heading", "children"]);

function check(condition: unknown, message: string): asserts condition {
	if (!condition) throw new Error(message);
}

/** contests.yaml の中身を、書いた順の一覧にする。 */
export function readSeries(source: unknown): readonly Series[] {
	return Object.entries(source as Readonly<Record<string, {readonly name?: unknown; readonly short?: unknown; readonly site?: unknown}>>).map(([id, {name, short, site}]) => {
		check(typeof name === "string" && name !== "", `Contest series ${id} needs a name`);
		check(short === undefined || (typeof short === "string" && short !== ""), `Invalid short name of contest series ${id}`);
		check(site === undefined || isSiteId(site), `Unknown site of contest series ${id}: ${String(site)}`);
		return {id, name, ...short === undefined ? {} : {short}, ...site === undefined ? {} : {site}};
	});
}

/** labels.yaml の中身を、書いた順の一覧にする。headings は、解法に付けないラベルの id。 */
export function readLabels(source: unknown): {readonly labels: readonly Label[]; readonly headings: ReadonlySet<string>} {
	const labels: Label[] = [];
	const headings = new Set<string>();
	const read = (nodes: LabelNodes, parents: readonly string[]): void => {
		for (const [id, node] of Object.entries(nodes)) {
			const unknown = Object.keys(node).filter(field => !NODE_FIELDS.has(field));
			check(LABEL_ID.test(id), `Invalid label id: ${id}`);
			check(unknown.length === 0, `Unknown field in label ${id}: ${unknown.join(", ")}`);
			check(typeof node.name === "string" && node.name !== "", `Label ${id} needs a name`);
			labels.push({id, name: node.name, aliases: node.aliases ?? [], parents: [...parents, ...node.also ?? []]});
			if (node.heading) headings.add(id);
			if (node.children) read(node.children, [id]);
		}
	};
	read(source as LabelNodes, []);

	const byId = new Map(labels.map(label => [label.id, label]));
	const names = new Set(labels.map(({name}) => name));
	check(byId.size === labels.length, `Duplicate label id: ${labels.find((label, i) => labels.findIndex(({id}) => id === label.id) !== i)?.id}`);
	check(names.size === labels.length, `Duplicate label name: ${labels.find((label, i) => labels.findIndex(({name}) => name === label.name) !== i)?.name}`);
	const climb = (id: string, below: readonly string[]): void => {
		check(byId.has(id), `Unknown parent of label ${below.at(-1)}: ${id}`);
		check(!below.includes(id), `Label ${id} is its own ancestor`);
		for (const parent of byId.get(id)!.parents) climb(parent, [...below, id]);
	};
	for (const {id} of labels) climb(id, []);
	return {labels, headings};
}

/** 並びを確かめる。開催の日時はデータに無いので、コンテストごとにまとまっていることと、同じ種類では回の順であることを見る。 */
function checkOrder(problems: readonly Problem[], series: readonly Series[]): void {
	const listed = new Set<string>();
	const rounds = new Map<string, number>();
	for (const [i, {contest, id, letter}] of problems.entries()) {
		const previous = problems[i - 1];
		const {series: {id: kind}, round} = contestOf(contest, series)!;
		const isAfter = contest === previous?.contest ? compareLetters(previous.letter, letter) < 0 : (round ?? 1) > (rounds.get(kind) ?? 0);
		check(isAfter && !listed.has(id), `${id} is out of order or listed twice`);
		listed.add(id);
		rounds.set(kind, round ?? 1);
	}
}

/** problems.jsonl の中身を読む。1行が1つの問題になる。 */
export function readProblems(text: string, series: readonly Series[], {labels, headings}: ReturnType<typeof readLabels>): readonly Problem[] {
	const byId = new Map(labels.map(label => [label.id, label]));
	const ancestorsOf = (id: string): readonly string[] => byId.get(id)!.parents.flatMap(parent => [parent, ...ancestorsOf(parent)]);
	const checkSolution = (problem: Problem, {from, labels: ids, by, note}: Solution): void => {
		const place = problem.id;
		const site = siteOf(contestOf(problem.contest, series)!.series);
		check(ids.length > 0, `${place} has a solution without labels`);
		check(from.every(source => site.sourceUrl(problem, source) !== undefined), `${place} has an invalid editorial: ${from.join(", ")}`);
		if (from.length > 0) check(by === undefined && note === undefined, `${place} has by or note in a solution with an editorial`);
		else check((by === "ai" || by === "author") && typeof note === "string" && note !== "", `${place} needs by and note in a solution without editorials`);
		for (const id of ids) {
			check(byId.has(id), `${place} has an unknown label: ${id}`);
			check(!headings.has(id), `${place} has a label that is only a heading: ${id}`);
		}
		const covered = ids.find(id => ids.some(other => ancestorsOf(other).includes(id)));
		check(covered === undefined, `${place} has both a label and its descendant: ${covered}`);
		check(new Set(ids).size === ids.length, `${place} has the same label twice: ${ids.join(", ")}`);
	};
	const problems = text.split("\n").filter(line => line !== "").map(line => {
		const problem = JSON.parse(line) as Problem;
		const {id, title, difficulty, solutions} = problem;
		for (const {contest, letter} of placesOf(problem)) {
			check(contestOf(contest, series), `${id} is in a contest out of scope: ${contest}`);
			check(typeof letter === "string" && letter !== "", `${id} needs a letter in ${contest}`);
		}
		check(typeof title === "string" && title !== "", `${id} needs a title`);
		check(difficulty === null || (Number.isInteger(difficulty) && difficulty >= 0), `Invalid difficulty of ${id}: ${difficulty}`);
		for (const solution of solutions) checkSolution(problem, solution);
		return problem;
	});
	checkOrder(problems, series);
	return problems;
}
