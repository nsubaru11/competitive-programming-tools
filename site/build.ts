// サイトを作り、このリポジトリの out/site に書き出す。
// リンク切れなどがあれば、一覧を表示して終了コード 1 で終わる。
// bun site/build.ts                               このリポジトリのサイトを作る
// bun site/build.ts --root <リポジトリの場所>     ほかのリポジトリのサイトを作る
import {rm} from "node:fs/promises";
import {join, resolve} from "node:path";
import {parseArgs} from "node:util";
import {buildSite} from "./generator/site";

const tools = join(import.meta.dir, "..");
const {values} = parseArgs({options: {root: {type: "string", default: tools}}});
const output = join(tools, "out/site");

const started = performance.now();
const {files, problems} = await buildSite({root: resolve(values.root), data: "site/data"});
await rm(output, {recursive: true, force: true});
await Promise.all([...files].map(([path, content]) => Bun.write(join(output, path), content)));

const pages = [...files.keys()].filter(path => path.endsWith(".html")).length;
console.log(`${pages} ページと ${files.size - pages} 個のファイルを ${output} に書き出した（${Math.round(performance.now() - started)} ms）。`);
for (const problem of problems) console.error(`エラー  ${problem}`);
process.exit(problems.length > 0 ? 1 : 0);
