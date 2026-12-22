import {join} from "node:path";
import type {App, Tool} from "./config";
import type {Context, OutputPage} from "./context";
import {html, Html} from "./html";
import {renderPage} from "./layout";
import {DEFAULT_LANGUAGE} from "./messages";

async function bundle(entry: string): Promise<string> {
	const {success, outputs, logs} = await Bun.build({entrypoints: [entry], target: "browser", format: "esm", minify: true});
	if (!success) throw new AggregateError(logs, `Failed to bundle ${entry}`);
	return outputs[0]!.text();
}

/** ブラウザで動くツールのページを作る。フォルダの page.html を枠に入れ、main.ts と style.css を読み込む。 */
export async function appPage({base, frame, repository, assets}: Context, {id, name, summary}: Tool, {folder, connect}: App): Promise<OutputPage> {
	return [`${id}/index.html`, renderPage(frame, {
		language: DEFAULT_LANGUAGE,
		trail: [{title: html`${name}`, url: `${base}${id}/`}],
		description: summary,
		program: {
			script: assets.add(`${id}.js`, await bundle(repository.pathOf(join(folder, "main.ts")))),
			style: assets.add(`${id}.css`, repository.read(`${folder}/style.css`)),
			connect,
		},
		main: new Html(repository.read(`${folder}/page.html`)),
	})];
}
