import {Glob} from "bun";
import {join, posix} from "node:path";
import type {FolderEntry, PageEntry} from "./config";

/** 説明ページ1つ分の場所。 */
export type Page = {
	/** 元の Markdown。リポジトリのルートからのパス。 */
	readonly source: string;
	/** サイトの中の場所。末尾は / にする。 */
	readonly path: string;
	/** `*` かフォルダを使って、まとめて書いたページか。 */
	readonly matched: boolean;
};

function scan(pattern: string, folder: string): readonly string[] {
	return [...new Glob(pattern).scanSync(folder)].map(file => file.replaceAll("\\", "/")).toSorted();
}

/** `*` を使った項目を、当てはまるファイルごとのページに分ける。 */
function matchedPages({source, path}: PageEntry, root: string): readonly Page[] {
	const [before = "", after] = source.split("*");
	if (after === undefined) return [{source, path, matched: false}];
	const files = scan(source, root);
	if (files.length === 0) throw new Error(`No file matches ${source}`);
	return files.map(file => ({source: file, path: path.replace("*", file.slice(before.length, file.length - after.length)), matched: true}));
}

/** フォルダの中のすべての Markdown を、同じ階層のページにする。README.md は、置いてあるフォルダのページになる。 */
function folderPages({folder, path, except}: FolderEntry, root: string): readonly Page[] {
	const found = scan("**/*.md", join(root, folder));
	const isIn = (file: string, name: string): boolean => {
		const path = posix.join(name.replaceAll("\\", "/"), "/").slice(0, -1);
		return file === path || file.startsWith(`${path}/`);
	};
	// 消したファイルの名前や書き間違いを残すと、載せないはずの文書を載せてしまう
	const unused = except.filter(name => !found.some(file => isIn(file, name)));
	if (unused.length > 0) throw new Error(`except of ${folder} matches no Markdown file: ${unused.join(", ")}`);
	const files = found.filter(file => !except.some(name => isIn(file, name)));
	if (!files.includes("README.md")) throw new Error(`${folder}/README.md does not exist`);
	return files
		.map(file => ({source: `${folder}/${file}`, path: path + file.replace(/(^|\/)README\.md$/, "$1").replace(/\.md$/, "/"), matched: true}))
		.toSorted((a, b) => a.path < b.path ? -1 : 1);
}

/** 設定の項目を、ページごとの場所に分ける。 */
export function expandPages(entries: readonly (PageEntry | FolderEntry)[], root: string): readonly Page[] {
	return entries.flatMap(entry => "folder" in entry ? folderPages(entry, root) : matchedPages(entry, root));
}
