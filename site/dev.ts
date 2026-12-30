// サイトを手元で表示する。ページを開くたびに作り直すので、直した内容は再読み込みで確かめられる。
// bun site/dev.ts                               このコンピューターからだけ開ける
// bun site/dev.ts --host 0.0.0.0                同じネットワークのスマートフォンからも開ける
// bun site/dev.ts --root <リポジトリの場所>     ほかのリポジトリのサイトを表示する
import {join, resolve} from "node:path";
import {parseArgs} from "node:util";
import type {Content} from "./generator/assets";
import {outputPath} from "./generator/output-path";
import {buildSite} from "./generator/site";

const {values} = parseArgs({
	options: {
		root: {type: "string", default: join(import.meta.dir, "..")},
		host: {type: "string", default: "localhost"},
		port: {type: "string", default: "4173"},
	},
});

let files: ReadonlyMap<string, Content> = new Map();

async function build(): Promise<string> {
	const site = await buildSite(resolve(values.root));
	// 前に作った画像などは残す。作り直した直後に、開いているページが読めるようにするため。ページは、消したものを開けないように入れ替える
	files = new Map([...[...files].filter(([path]) => !path.endsWith(".html")), ...site.files]);
	for (const problem of site.problems) console.error(`エラー  ${problem}`);
	return site.base;
}

const base = await build();
const server = Bun.serve({
	hostname: values.host,
	port: Number(values.port),
	async fetch(request) {
		const {pathname} = new URL(request.url);
		if (!pathname.startsWith(base)) return Response.redirect(base);
		const file = outputPath(pathname, base);
		if (file?.endsWith(".html")) await build();
		const content = file === null ? undefined : files.get(file);
		if (file === null || content === undefined) return new Response(files.get("404.html"), {status: 404, headers: {"content-type": "text/html; charset=utf-8"}});
		return new Response(content, {headers: {"content-type": Bun.file(file).type, "cache-control": "no-store"}});
	},
});
console.log(`${server.url.origin}${base} で表示しています。Ctrl+C で終わります。`);
