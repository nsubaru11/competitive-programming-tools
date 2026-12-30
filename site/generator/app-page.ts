import {loadApp} from "./app";
import type {App, Item} from "./config";
import {sharedImage, type Context, type OutputPage} from "./context";
import {html} from "./html";
import {renderPage} from "./layout";
import {DEFAULT_LANGUAGE} from "./messages";

/** ブラウザで動くツールのページ。フォルダの page.html を、共通の枠に入れる。 */
export async function appPage(context: Context, {id, name, summary, image}: Item, app: App): Promise<OutputPage> {
	const {body, program} = await loadApp(context, app);
	const url = `${context.base}${id}/`;
	return [`${id}/index.html`, renderPage(context.frame, {
		language: DEFAULT_LANGUAGE,
		trail: [{title: html`${name}`, url}],
		url,
		description: summary,
		image: image && sharedImage(context, image),
		program,
		main: body,
	})];
}
