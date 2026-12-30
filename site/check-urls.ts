// 公開中のページの URL が、次に公開するサイトから消えていないかを確かめる。build.ts で書き出した後に動かす。
// 消えていれば、一覧を表示して終了コード 1 で終わる。わざと消したページは、site.yaml の removed に書く。
// bun site/check-urls.ts                               このリポジトリのサイトを確かめる
// bun site/check-urls.ts --root <リポジトリの場所>     ほかのリポジトリのサイトを確かめる
import {join, resolve} from "node:path";
import {parseArgs} from "node:util";
import {DATA, readConfig} from "./generator/config";
import {lostPages, readSitemap, SITEMAP} from "./generator/sitemap";

/** 公開中の一覧を待つ時間（ミリ秒）。 */
const TIMEOUT = 30_000;

const tools = join(import.meta.dir, "..");
const {values} = parseArgs({options: {root: {type: "string", default: tools}}});
const {info} = await readConfig(join(resolve(values.root), DATA));

const address = info.url + SITEMAP;
const next = readSitemap(await Bun.file(join(tools, "out/site", SITEMAP)).text());
if (!next.includes(info.url)) throw new Error(`out/site is not built from ${values.root}`);
const response = await fetch(address, {signal: AbortSignal.timeout(TIMEOUT)});
if (response.status === 404) {
	console.log(`${address} がまだ公開されていないので、比べずに終わる。`);
	process.exit();
}
// 比べられないまま公開すると、消えたことに気付けない
if (!response.ok) throw new Error(`${address}: HTTP ${response.status}`);
const published = readSitemap(await response.text());
const lost = lostPages(published, next, info);
for (const url of lost) console.error(`エラー  公開中のページが無くなる: ${url}`);
if (lost.length > 0) process.exit(1);
console.log(`公開中の ${published.length} ページの URL は、次のサイトでも使える。`);
