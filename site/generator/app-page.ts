import {join} from "node:path";
import {pathToFileURL} from "node:url";
import type {App, Item} from "./config";
import type {Context, OutputPage} from "./context";
import {html, Html} from "./html";
import {renderPage} from "./layout";
import {DEFAULT_LANGUAGE} from "./messages";

async function bundle(entry: string): Promise<string> {
	const {success, outputs, logs} = await Bun.build({entrypoints: [entry], target: "browser", format: "esm", minify: true});
	if (!success) throw new AggregateError(logs, `Failed to bundle ${entry}`);
	return outputs[0]!.text();
}

/** data.ts の readData が返した値を JSON のファイルにし、その URL を返す。data.ts が無ければ null。 */
async function addData({repository, assets}: Context, id: string, folder: string): Promise<string | null> {
	const path = `${folder}/data.ts`;
	if (!repository.exists(path)) return null;
	const {readData} = await import(pathToFileURL(repository.pathOf(path)).href) as {readonly readData?: (root: string) => unknown};
	const data = await readData?.(repository.pathOf(""));
	if (data === undefined) throw new Error(`${path} must export readData that returns a value`);
	return assets.add(`${id}.json`, JSON.stringify(data));
}

/** ブラウザで動くツールのページを作る。フォルダの page.html を枠に入れ、main.ts と style.css を読み込む。 */
export async function appPage(context: Context, {id, name, summary}: Item, {folder, connect}: App): Promise<OutputPage> {
	const {base, frame, repository, assets} = context;
	return [`${id}/index.html`, renderPage(frame, {
		language: DEFAULT_LANGUAGE,
		trail: [{title: html`${name}`, url: `${base}${id}/`}],
		description: summary,
		program: {
			script: assets.add(`${id}.js`, await bundle(repository.pathOf(join(folder, "main.ts")))),
			style: assets.add(`${id}.css`, repository.read(`${folder}/style.css`)),
			data: await addData(context, id, folder),
			connect,
		},
		main: new Html(repository.read(`${folder}/page.html`)),
	})];
}
