// サイトを作るときに Bun で動き、画面が読むデータを作る。誤りがあれば、サイトを作らずに失敗する。
import {readLabels, readProblems, type LabelData} from "./domain/data-reader";

const DATA = `${import.meta.dir}/data`;

export async function readData(): Promise<LabelData> {
	const vocabulary = readLabels(Bun.YAML.parse(await Bun.file(`${DATA}/labels.yaml`).text()));
	return {labels: vocabulary.labels, problems: readProblems(await Bun.file(`${DATA}/problems.jsonl`).text(), vocabulary)};
}
