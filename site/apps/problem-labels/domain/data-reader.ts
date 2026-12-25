import type {Label} from "./label";
import {compareProblems, LETTERS, type Problem, type Solution} from "./problem";

/** 画面が読むデータ。 */
export type LabelData = {
	readonly labels: readonly Label[];
	/** 回と記号の順に並べた問題。 */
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

/** problems.jsonl の中身を読む。1行が1つの問題になる。 */
export function readProblems(text: string, {labels, headings}: ReturnType<typeof readLabels>): readonly Problem[] {
	const byId = new Map(labels.map(label => [label.id, label]));
	const ancestorsOf = (id: string): readonly string[] => byId.get(id)!.parents.flatMap(parent => [parent, ...ancestorsOf(parent)]);
	const checkSolution = (place: string, {from, labels: ids}: Solution): void => {
		check(ids.length > 0, `${place} has a solution without labels`);
		check(from.every(source => source === "pdf" || Number.isInteger(source)), `${place} has an invalid editorial: ${from.join(", ")}`);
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
		const {contest, id, letter, title, difficulty, solutions} = problem;
		check(/^abc\d{3,}$/.test(contest), `Invalid contest of ${id}: ${contest}`);
		check(LETTERS.includes(letter), `Invalid letter of ${id}: ${letter}`);
		check(typeof title === "string" && title !== "", `${id} needs a title`);
		check(difficulty === null || (Number.isInteger(difficulty) && difficulty >= 0), `Invalid difficulty of ${id}: ${difficulty}`);
		for (const solution of solutions) checkSolution(id, solution);
		return problem;
	});
	const misplaced = problems.find((problem, i) => i > 0 && compareProblems(problems[i - 1]!, problem) >= 0);
	check(!misplaced, `${misplaced?.id} is out of order or listed twice`);
	return problems;
}
