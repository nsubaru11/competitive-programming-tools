// サイトを作り、リポジトリのルートの out/site に書き出す。
// リンク切れなどがあれば、一覧を表示して終了コード 1 で終わる。
import {rm} from "node:fs/promises";
import {join} from "node:path";
import {buildSite} from "./generator/site";

const root = join(import.meta.dir, "..");
const output = join(root, "out/site");

const started = performance.now();
const {files, problems} = await buildSite({root, data: "site/data"});
await rm(output, {recursive: true, force: true});
await Promise.all([...files].map(([path, content]) => Bun.write(join(output, path), content)));

const pages = [...files.keys()].filter(path => path.endsWith(".html")).length;
console.log(`${pages} ページと ${files.size - pages} 個のファイルを ${output} に書き出した（${Math.round(performance.now() - started)} ms）。`);
for (const problem of problems) console.error(`エラー  ${problem}`);
process.exit(problems.length > 0 ? 1 : 0);
