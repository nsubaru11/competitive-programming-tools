// サイトを作るときに Bun で動き、画面が読むデータを作る。誤りがあれば、サイトを作らずに失敗する。
import {readLabels, readProblems, readSeries, type LabelData} from "./domain/data-reader";

const DATA = `${import.meta.dir}/data`;

export async function readData(): Promise<LabelData> {
	const series = readSeries(Bun.YAML.parse(await Bun.file(`${DATA}/contests.yaml`).text()));
	const vocabulary = readLabels(Bun.YAML.parse(await Bun.file(`${DATA}/labels.yaml`).text()));
	return {series, labels: vocabulary.labels, problems: readProblems(await Bun.file(`${DATA}/problems.jsonl`).text(), series, vocabulary)};
}
