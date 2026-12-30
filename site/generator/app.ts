import {basename, join} from "node:path";
import {pathToFileURL} from "node:url";
import type {App} from "./config";
import type {Context} from "./context";
import {Html} from "./html";
import type {Program} from "./layout";
import type {Repository} from "./repository";

/** ページに組み込めるようにしたツール。body は page.html の中身。 */
export type LoadedApp = {readonly body: Html; readonly program: Program};

async function bundle(entry: string): Promise<string> {
	const {success, outputs, logs} = await Bun.build({entrypoints: [entry], target: "browser", format: "esm", minify: true});
	if (!success) throw new AggregateError(logs, `Failed to bundle ${entry}`);
	return outputs[0]!.text();
}

/** data.ts の readData が返した値を JSON にする。data.ts が無ければ null。 */
async function readJson(repository: Repository, folder: string): Promise<string | null> {
	const path = `${folder}/data.ts`;
	if (!repository.exists(path)) return null;
	const {readData} = await import(pathToFileURL(repository.pathOf(path)).href) as {readonly readData?: (root: string) => unknown};
	const json: string | undefined = JSON.stringify(await readData?.(repository.pathOf("")));
	if (json === undefined) throw new Error(`${path} must export readData that returns a JSON value`);
	return json;
}

/** ブラウザで動くツールを読み、スクリプト、CSS、データをサイトのファイルに足す。ファイルの名前には、フォルダの名前を使う。 */
export async function loadApp({repository, assets}: Context, {folder, connect}: App): Promise<LoadedApp> {
	const name = basename(folder);
	const json = await readJson(repository, folder);
	return {
		body: new Html(repository.read(`${folder}/page.html`)),
		program: {
			script: assets.add(`${name}.js`, await bundle(repository.pathOf(join(folder, "main.ts")))),
			style: assets.addStyle(repository.pathOf(`${folder}/style.css`), `${name}.css`),
			data: json && assets.add(`${name}.json`, json),
			connect,
		},
	};
}
