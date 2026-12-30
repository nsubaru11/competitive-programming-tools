import {basename, join} from "node:path";
import {pathToFileURL} from "node:url";
import type {App} from "./config";
import type {Context} from "./context";
import {Html} from "./html";
import type {Program} from "./layout";
import type {Repository} from "./repository";

/** ページに組み込めるようにしたツール。body は page.html の中身。 */
export type LoadedApp = {readonly body: Html; readonly program: Program};

/** どのツールのスクリプトにも加える処理。 */
const COMMON = join(import.meta.dir, "browser/in-page-links.ts");

async function bundle(entry: string, format: "esm" | "iife"): Promise<string> {
	const {success, outputs, logs} = await Bun.build({entrypoints: [entry], target: "browser", format, minify: true});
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
	const scripts = await Promise.all([bundle(COMMON, "iife"), bundle(repository.pathOf(join(folder, "main.ts")), "esm")]);
	return {
		body: new Html(repository.read(`${folder}/page.html`)),
		program: {
			script: assets.add(`${name}.js`, scripts.join("\n")),
			style: assets.addStyle(repository.pathOf(`${folder}/style.css`), `${name}.css`),
			data: json && assets.add(`${name}.json`, json),
			connect,
		},
	};
}
