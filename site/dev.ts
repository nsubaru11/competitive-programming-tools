// サイトを手元で表示する。ページを開くたびに作り直すので、直した内容は再読み込みで確かめられる。
// bun run --cwd site dev                    このコンピューターからだけ開ける
// bun run --cwd site dev --host 0.0.0.0     同じネットワークのスマートフォンからも開ける
import {join} from "node:path";
import {parseArgs} from "node:util";
import type {Content} from "./generator/assets";
import {buildSite} from "./generator/site";

const {values} = parseArgs({
	options: {
		host: {type: "string", default: "localhost"},
		port: {type: "string", default: "4173"},
	},
});

/** 前に作ったファイルも残す。作り直した直後に、開いているページが画像などを読めるようにするため。 */
const files = new Map<string, Content>();

async function build(): Promise<string> {
	const site = await buildSite({root: join(import.meta.dir, ".."), data: "site/data"});
	for (const [path, content] of site.files) files.set(path, content);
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
		const path = pathname.slice(base.length);
		const file = path === "" || path.endsWith("/") ? `${path}index.html` : path;
		if (file.endsWith(".html")) await build();
		const content = files.get(file);
		if (content === undefined) return new Response(files.get("404.html"), {status: 404, headers: {"content-type": "text/html; charset=utf-8"}});
		return new Response(content, {headers: {"content-type": Bun.file(file).type, "cache-control": "no-store"}});
	},
});
console.log(`${server.url.origin}${base} で表示しています。Ctrl+C で終わります。`);
