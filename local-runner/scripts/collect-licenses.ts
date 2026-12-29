// 配布物の実行ファイルに入る第三者のソフトウェアを調べ、一覧とライセンスの原文を書き出す。
// bun scripts/collect-licenses.ts   package.json の packageManager の Bun について、release/licenses に書き出す
// Bun のソース、crates.io、npm から取得する。git と cargo が PATH に要る。
// 原文が見つからない部品があれば、一覧を表示して終了コード 1 で終わる。

import {spawnSync} from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {setTimeout as sleep} from "node:timers/promises";
import {fileURLToPath} from "node:url";

const RUNNER_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RUST_TARGETS = ["x86_64-unknown-linux-gnu", "x86_64-pc-windows-msvc"];
/** 取得したファイルの中で、ライセンスの原文とみなす名前。 */
const LICENSE_FILE = /^(?:un)?(?:licen[sc]e|copying|copyright|notice)(?:[-._].*)?$/i;
const PARALLEL_REQUESTS = 12;

type Component = {
	readonly group: string;
	readonly name: string;
	/** バージョンかコミット。移植元のように特定できないものは空。 */
	readonly version: string;
	readonly license: string;
	readonly source: string;
	/** 原文。空なら、見つからなかった。 */
	readonly texts: readonly string[];
};

/** Bun が固定するコミットのうち、原文を読むファイル。パスは、それぞれのリポジトリのルートから。 */
const LIBRARIES: Readonly<Record<string, {readonly license: string; readonly files: readonly string[]}>> = {
	"boringssl": {license: "Apache-2.0 ほか", files: ["LICENSE"]},
	"brotli": {license: "MIT", files: ["LICENSE"]},
	"cares": {license: "MIT", files: ["LICENSE.md"]},
	"hdrhistogram": {license: "CC0-1.0 または BSD-2-Clause", files: ["LICENSE.txt", "COPYING.txt"]},
	"highway": {license: "BSD-3-Clause または Apache-2.0", files: ["LICENSE"]},
	"libarchive": {license: "BSD-2-Clause ほか", files: ["COPYING"]},
	"libdeflate": {license: "MIT", files: ["COPYING"]},
	"libjpeg-turbo": {license: "IJG、BSD-3-Clause、zlib", files: ["LICENSE.md", "README.ijg"]},
	"libspng": {license: "BSD-2-Clause", files: ["LICENSE"]},
	"libuv": {license: "MIT ほか", files: ["LICENSE", "LICENSE-extra"]},
	"libwebp": {license: "BSD-3-Clause", files: ["COPYING", "PATENTS"]},
	"lolhtml": {license: "BSD-3-Clause", files: ["LICENSE"]},
	"lshpack": {license: "MIT", files: ["LICENSE"]},
	"lsqpack": {license: "MIT", files: ["LICENSE"]},
	"lsquic": {license: "MIT、BSD-3-Clause", files: ["LICENSE", "LICENSE.chrome"]},
	"mimalloc": {license: "MIT", files: ["LICENSE"]},
	"picohttpparser": {license: "MIT", files: ["picohttpparser.c"]},
	"rust-argon2": {license: "MIT または Apache-2.0", files: ["LICENSE-MIT"]},
	"tinycc": {license: "LGPL-2.1", files: ["COPYING"]},
	"zlib": {license: "Zlib", files: ["LICENSE.md"]},
	"zstd": {license: "BSD-3-Clause", files: ["LICENSE"]},
};

/** WebKit の原文。JavaScriptCore、WTF、bmalloc と、Bun が写した WebCore の一部が入る。 */
const WEBKIT_FILES: readonly (readonly [string, string, readonly string[]])[] = [
	["JavaScriptCore", "LGPL-2.0-or-later、BSD-2-Clause", ["Source/JavaScriptCore/COPYING.LIB"]],
	["WebCore", "LGPL-2.0-or-later、LGPL-2.1-or-later、BSD-2-Clause", ["Source/WebCore/LICENSE-LGPL-2", "Source/WebCore/LICENSE-LGPL-2.1", "Source/WebCore/LICENSE-APPLE"]],
	["WTF と JavaScriptCore に入っている部品", "Apache-2.0 WITH LLVM-exception、MIT、BSD-3-Clause ほか", [
		"Source/WTF/LICENSE-LLVM.txt",
		"Source/WTF/LICENSE-dragonbox.txt",
		"Source/WTF/LICENSE-libc++.txt",
		"Source/WTF/LICENSE-simde.txt",
		"Source/WTF/wtf/dtoa/COPYING",
		"Source/WTF/wtf/dtoa/LICENSE",
		"Source/WTF/wtf/fast_float/LICENSE",
		"Source/WTF/wtf/simdutf/LICENSE-simdutf.txt",
		"Source/JavaScriptCore/disassembler/zydis/LICENSE-zycore.txt",
		"Source/JavaScriptCore/disassembler/zydis/LICENSE-zydis.txt",
		"Source/JavaScriptCore/runtime/temporal/core/LICENSE-icu4x.txt",
		"Source/JavaScriptCore/runtime/temporal/core/LICENSE-temporal_rs.txt",
	]],
];

/** Rust の標準ライブラリに入る crate のうち、Windows と Linux で使うもの。 */
const RUST_STD_CRATES = new Set(["addr2line", "adler2", "cfg-if", "foldhash", "gimli", "hashbrown", "libc", "memchr", "miniz_oxide", "object", "rustc-demangle"]);

/** Bun のソースに移植元として書かれていて、Bun の LICENSE.md に無いもの。 */
const UNLISTED_ORIGINS: readonly (readonly [string, string])[] = [
	["https://github.com/parcel-bundler/lightningcss", "MPL-2.0"],
	["https://github.com/devongovett/glob-match", "MIT"],
	["https://github.com/isaacs/minimatch", "ISC"],
	["https://github.com/facebook/react", "MIT"],
	["https://github.com/ziglang/zig", "MIT"],
	["https://github.com/mafintosh/end-of-stream", "MIT"],
	["https://github.com/mafintosh/pump", "MIT"],
	["https://github.com/watson/ci-info", "MIT"],
	["https://github.com/frmdstryr/zhp", "MIT"],
];

/** 配布元のよくある場所に原文が無いものと、代わりに読むファイル。 */
const TEXT_SOURCES: Readonly<Record<string, string>> = {
	"selectors": "https://raw.githubusercontent.com/servo/rust-cssparser/HEAD/LICENSE",
	"blake2b_simd": "https://raw.githubusercontent.com/oconnor663/blake2_simd/HEAD/LICENSE",
	"esquery": "https://raw.githubusercontent.com/estools/esquery/HEAD/license.txt",
	"acorn": "https://raw.githubusercontent.com/acornjs/acorn/HEAD/acorn/LICENSE",
	// 宣言（MIT）だけで、許諾文は公開されていない
	"postcss-media-query-parser": "https://raw.githubusercontent.com/dryoma/postcss-media-query-parser/HEAD/package.json",
	// 切り出し元の Handlebars の原文
	"handlebars-parser": "https://raw.githubusercontent.com/handlebars-lang/handlebars.js/HEAD/LICENSE",
};

/** Bun の LICENSE.md にあるが、固定したバージョンを別に載せるもの。 */
const LISTED_ELSEWHERE = new Set(["icu", "simdutf", "usockets", "uwebsockets"]);

const missing: string[] = [];

/** 同時に送る数を抑えながら、すべてに run を当てる。結果は元の順に並べる。 */
async function mapParallel<T, R>(items: readonly T[], run: (item: T) => Promise<R>): Promise<R[]> {
	const results: R[] = [];
	let next = 0;
	await Promise.all(Array.from({length: PARALLEL_REQUESTS}, async () => {
		while (next < items.length) {
			const index = next++;
			results[index] = await run(items[index]!);
		}
	}));
	return results;
}

/** 取得する。無ければ null、それ以外の失敗はエラーにする。 */
async function request(url: string, headers: Readonly<Record<string, string>> = {}): Promise<Response | null> {
	for (let attempt = 1; ; attempt++) {
		const response = await fetch(url, {headers}).catch(error => {
			if (attempt >= 3) throw error;
			return null;
		});
		if (response?.ok) return response;
		if (response && response.status === 404) return null;
		if (response && attempt >= 3) throw new Error(`${url}: ${response.status}`);
		await sleep(attempt * 1000);
	}
}

async function requestText(url: string, headers?: Readonly<Record<string, string>>): Promise<string | null> {
	return await (await request(url, headers))?.text() ?? null;
}

function rawUrl(repository: string, ref: string, file: string): string {
	return `https://raw.githubusercontent.com/${repository}/${ref}/${file}`;
}

/** C のソースが先頭のコメントに条件を書いているときは、そのコメントだけを取り出す。 */
function licensePart(file: string, text: string): string {
	return file.endsWith(".c") ? /^\/\*[\s\S]*?\*\//.exec(text)?.[0] ?? "" : text;
}

async function readRepositoryFiles(repository: string, ref: string, files: readonly string[]): Promise<string[]> {
	return Promise.all(files.map(async file => {
		// raw.githubusercontent.com は、どのブランチからもたどれないコミットのファイルを返さないことがある
		const text = await requestText(rawUrl(repository, ref, file)) ?? await requestText(`https://api.github.com/repos/${repository}/contents/${file}?ref=${ref}`, {Accept: "application/vnd.github.raw"});
		if (text === null) missing.push(`${repository}@${ref} does not have ${file}`);
		return text === null ? "" : licensePart(file, text);
	})).then(texts => texts.filter(text => text !== ""));
}

/** リポジトリのフォルダから順に上へ、よくある名前で原文を探す。 */
async function findRepositoryLicense(repository: string, folder: string): Promise<string[]> {
	const names = ["LICENSE", "LICENSE.md", "LICENSE.txt", "LICENSE-MIT", "LICENSE-MIT.txt", "license", "license.md", "LICENCE", "LICENSE-MIT-Tamas", "COPYING", "LICENSE.TXT"];
	const segments = folder === "" ? [] : folder.split("/");
	for (let depth = segments.length; depth >= 0; depth--) {
		const base = segments.slice(0, depth).map(segment => `${segment}/`).join("");
		for (const name of names) {
			const text = await requestText(rawUrl(repository, "HEAD", base + name));
			if (text !== null) return [text];
		}
	}
	return [];
}

/** MIT を選べる部品では MIT の原文だけを、ほかではすべての原文を残す。 */
function chooseTexts(license: string, texts: ReadonlyMap<string, string>): string[] {
	const mit = [...texts].filter(([name]) => /mit/i.test(name));
	return (/\bMIT\b/.test(license) && !/\bAND\b/.test(license) && mit.length > 0 ? mit : [...texts]).map(([, text]) => text);
}

/** crate や npm のパッケージの、最上位のフォルダにある原文と、宣言されたライセンス。 */
async function readArchive(url: string): Promise<{readonly texts: ReadonlyMap<string, string>; readonly files: ReadonlyMap<string, File>}> {
	const response = await request(url);
	if (!response) throw new Error(`${url}: not found`);
	const files = await new Bun.Archive(await response.arrayBuffer()).files();
	const texts = new Map<string, string>();
	for (const [name, file] of files) {
		const [, base, ...rest] = name.split("/");
		if (base && rest.length === 0 && LICENSE_FILE.test(base)) texts.set(base, await file.text());
	}
	// REUSE の形式では、原文を LICENSES に置く。MIT のファイルは著作者の欄が空のひな形なので、Apache-2.0 を使う
	const apache = [...files].find(([name]) => /^[^/]+\/LICENSES\/Apache-2\.0\.txt$/.test(name));
	if (texts.size === 0 && apache) texts.set("Apache-2.0.txt", await apache[1].text());
	return {texts, files};
}

async function readCrate(group: string, name: string, version: string, license: string): Promise<Component> {
	const {texts} = await readArchive(`https://static.crates.io/crates/${name}/${name}-${version}.crate`);
	return {group, name, version, license, source: `https://crates.io/crates/${name}/${version}`, texts: chooseTexts(license, texts)};
}

async function readNpmPackage(group: string, name: string, version: string): Promise<Component> {
	const manifest = await (await request(`https://registry.npmjs.org/${name}/${version}`))?.json() as {version: string; license?: unknown; dist: {tarball: string}} | undefined;
	if (!manifest) throw new Error(`npm does not have ${name}@${version}`);
	const {texts, files} = await readArchive(manifest.dist.tarball);
	// 原文を README にだけ書いたパッケージもある
	const readme = [...files].find(([file]) => /^[^/]+\/readme(?:\.\w+)?$/i.test(file));
	const readmeText = texts.size === 0 && readme ? await readme[1].text() : "";
	const section = /^#+ *licen[sc]e[\s\S]*/im.exec(readmeText)?.[0];
	return {
		group,
		name,
		version: version === "latest" ? "" : manifest.version,
		license: typeof manifest.license === "string" ? manifest.license : "MIT",
		source: `https://www.npmjs.com/package/${name}`,
		texts: texts.size > 0 ? [...texts.values()] : section ? [section] : [],
	};
}

function run(command: string, args: readonly string[], cwd: string, env: Readonly<Record<string, string>> = {}): string {
	const result = spawnSync(command, args, {cwd, encoding: "utf8", env: {...process.env, ...env}, maxBuffer: 64 * 1024 * 1024});
	if (result.status !== 0) throw new Error(`${command} ${args.join(" ")}\n${result.stderr}`);
	return result.stdout;
}

/** Bun のソースのうち、調べるのに要るファイルだけを取り出す。 */
function checkoutBun(version: string, folder: string): void {
	run("git", ["clone", "--quiet", "--depth", "1", "--filter=blob:none", "--no-checkout", "--branch", `bun-v${version}`, "https://github.com/oven-sh/bun", folder], path.dirname(folder));
	run("git", ["sparse-checkout", "set", "--no-cone", "/*", "!/*/", "/scripts/build/deps/", "/src/", "/packages/*/LICENSE"], folder);
	run("git", ["checkout", "--quiet"], folder);
}

/** コミットのソースを開ける場所。GitHub のページが無いコミットは、アーカイブを指す。 */
async function sourceLink(repository: string, commit: string): Promise<string> {
	const page = `https://github.com/${repository}/tree/${commit}`;
	return await request(page) ? page : `https://github.com/${repository}/archive/${commit}.tar.gz`;
}

/** scripts/build/deps の定義から、部品の名前、リポジトリ、コミットを読む。 */
function readPinnedLibraries(bun: string): Map<string, {readonly repository: string; readonly commit: string}> {
	const folder = path.join(bun, "scripts/build/deps");
	const libraries = new Map<string, {repository: string; commit: string}>();
	for (const file of fs.readdirSync(folder).filter(name => name.endsWith(".ts"))) {
		const code = fs.readFileSync(path.join(folder, file), "utf8");
		const name = /^\s*name: "([^"]+)"/m.exec(code)?.[1];
		const repository = /^\s*repo: "([^"]+)"/m.exec(code)?.[1];
		const constant = /^\s*commit: (\w+)/m.exec(code)?.[1];
		const commit = constant && new RegExp(`const ${constant} = "([0-9a-f]{40})"`).exec(code)?.[1];
		if (name && repository && commit) libraries.set(name, {repository, commit});
	}
	return libraries;
}

/** cargo で、実行ファイルに残る crate を調べる。ビルドのときだけ動くもの（手続きマクロなど）は除く。 */
async function listCrates(bun: string, libraries: ReturnType<typeof readPinnedLibraries>): Promise<Map<string, {readonly name: string; readonly version: string; readonly license: string}>> {
	for (const [, name] of fs.readFileSync(path.join(bun, "Cargo.toml"), "utf8").matchAll(/path = "vendor\/([^"]+)"/g)) {
		const library = libraries.get(name!);
		if (!library) throw new Error(`Cargo.toml uses an unknown vendored crate: ${name}`);
		const archive = await request(`https://codeload.github.com/${library.repository}/tar.gz/${library.commit}`);
		if (!archive) throw new Error(`Not found: ${library.repository}@${library.commit}`);
		for (const [file, content] of await new Bun.Archive(await archive.arrayBuffer()).files()) {
			const target = path.join(bun, "vendor", name!, ...file.split("/").slice(1));
			fs.mkdirSync(path.dirname(target), {recursive: true});
			fs.writeFileSync(target, Buffer.from(await content.arrayBuffer()));
		}
	}
	const crates = new Map<string, {name: string; version: string; license: string}>();
	for (const target of RUST_TARGETS) {
		// Bun の指定する nightly は、依存を調べるだけなら要らない
		const output = run("cargo", ["tree", "--locked", "-p", "bun_runtime", "-e", "normal,no-proc-macro", "--target", target, "--prefix", "none", "-f", "{p}|{l}"], bun, {
			CARGO_HOME: path.join(path.dirname(bun), "cargo-home"),
			RUSTUP_TOOLCHAIN: "stable",
		});
		for (const line of output.split("\n")) {
			// フォルダを指す crate（Bun 自身と vendor）には、バージョンの後にパスが付く
			const [, name, version, license] = /^(\S+) v(\S+)\|(.*?)(?: \(\*\))?$/.exec(line.trim()) ?? [];
			if (name && version) crates.set(`${name} ${version}`, {name, version, license: license ?? ""});
		}
	}
	return crates;
}

async function collect(version: string, bun: string): Promise<Component[]> {
	const libraries = readPinnedLibraries(bun);
	const read = (file: string) => fs.readFileSync(path.join(bun, file), "utf8");
	const list = read("LICENSE.md");
	const components: Component[] = [];

	components.push({group: "Bun", name: "Bun", version, license: "MIT", source: `https://github.com/oven-sh/bun/tree/bun-v${version}`, texts: [list]});
	for (const [name, folder] of [["uSockets", "packages/bun-usockets"], ["uWebSockets", "packages/bun-uws"], ["clap", "src/clap"]] as const) {
		components.push({group: "Bun", name: `${name}（Bun の改変版）`, version, license: name === "clap" ? "MIT" : "Apache-2.0", source: `https://github.com/oven-sh/bun/tree/bun-v${version}/${folder}`, texts: [read(`${folder}/LICENSE`)]});
	}

	const webkit = /WEBKIT_VERSION = "([0-9a-f]{40})"/.exec(read("scripts/build/deps/webkit.ts"))![1]!;
	const node = /NODEJS_VERSION = "([^"]+)"/.exec(read("scripts/build/deps/nodejs-headers.ts"))![1]!;
	const icu = JSON.parse((await requestText(rawUrl("oven-sh/WebKit", webkit, "icu/source.json")))!) as {version: string};
	const group = "C、C++";
	for (const [name, license, files] of WEBKIT_FILES) {
		components.push({group, name, version: webkit, license, source: `https://github.com/oven-sh/WebKit/tree/${webkit}`, texts: await readRepositoryFiles("oven-sh/WebKit", webkit, files)});
	}
	components.push(
		{group, name: "ICU", version: icu.version, license: "Unicode-3.0 ほか", source: `https://github.com/unicode-org/icu/tree/release-${icu.version}`, texts: await readRepositoryFiles("unicode-org/icu", `release-${icu.version}`, ["LICENSE"])},
		{group, name: "Node.js", version: node, license: "MIT ほか", source: `https://github.com/nodejs/node/tree/v${node}`, texts: await readRepositoryFiles("nodejs/node", `v${node}`, ["LICENSE"])},
		{group, name: "SQLite", version: /#define SQLITE_VERSION\s+"([^"]+)"/.exec(read("src/jsc/bindings/sqlite/sqlite3_local.h"))?.[1] ?? "", license: "パブリックドメイン", source: "https://www.sqlite.org/copyright.html", texts: ["The author disclaims copyright to this source code."]},
	);
	for (const [name, {repository, commit}] of libraries) {
		const known = LIBRARIES[name];
		if (!known) {
			missing.push(`${name} (${repository}): add it to LIBRARIES`);
			continue;
		}
		components.push({group, name, version: commit, license: known.license, source: await sourceLink(repository, commit), texts: await readRepositoryFiles(repository, commit, known.files)});
	}

	// Bun は libstdc++ と libgcc を、Linux の起動プログラムは glibc と libgcc を静的にリンクする
	components.push(
		{group, name: "libstdc++、libgcc", version: "", license: "GPL-3.0-or-later WITH GCC-exception-3.1", source: "https://github.com/gcc-mirror/gcc/tree/releases/gcc-13.3.0", texts: await readRepositoryFiles("gcc-mirror/gcc", "releases/gcc-13.3.0", ["COPYING.RUNTIME", "COPYING3"])},
		{group, name: "glibc（Linux の起動プログラム）", version: "2.39", license: "LGPL-2.1-or-later ほか", source: "https://launchpad.net/ubuntu/noble/+source/glibc", texts: await readRepositoryFiles("bminor/glibc", "glibc-2.39", ["COPYING.LIB", "LICENSES"])},
	);

	const crates = await listCrates(bun, libraries);
	components.push(...await mapParallel([...crates.values()], ({name, version, license}) => readCrate("Rust", name, version, license)));

	const toolchain = /nightly-(\d{4}-\d{2}-\d{2})/.exec(read("rust-toolchain.toml"))![1]!;
	const rust = (await requestText(`https://static.rust-lang.org/dist/${toolchain}/channel-rust-nightly-git-commit-hash.txt`))!.trim();
	components.push({group: "Rust", name: "Rust の標準ライブラリ", version: rust, license: "MIT または Apache-2.0", source: `https://github.com/rust-lang/rust/tree/${rust}`, texts: await readRepositoryFiles("rust-lang/rust", rust, ["LICENSE-MIT", "library/compiler-builtins/LICENSE.txt"])});
	const stdLock = (await requestText(rawUrl("rust-lang/rust", rust, "library/Cargo.lock")))!;
	const stdCrates = [...stdLock.matchAll(/^name = "([^"]+)"\r?\nversion = "([^"]+)"/gm)]
		.map(([, name, version]) => ({name: name!, version: version!}))
		.filter(({name, version}) => RUST_STD_CRATES.has(name) && !crates.has(`${name} ${version}`));
	components.push(...await mapParallel(stdCrates, ({name, version}) => readCrate("Rust", name, version, name === "foldhash" ? "Zlib" : "MIT OR Apache-2.0")));

	const fallbacks = new Set([...read("src/node-fallbacks/bun.lock").matchAll(/^    "[^"]+": \["((?:@[^/"]+\/)?[^@"]+@[^"]+)"/gm)].map(([, id]) => id!));
	components.push(...await mapParallel([...fallbacks], id => {
		const at = id.lastIndexOf("@");
		return readNpmPackage("JavaScript", id.slice(0, at), id.slice(at + 1));
	}));

	// Bun の LICENSE.md が挙げる移植元。固定したコミットが無いので、今の原文を読む
	const pinned = new Set([...libraries.values()].map(({repository}) => repository.split("/")[1]!.toLowerCase()));
	const origins = new Map<string, string>(UNLISTED_ORIGINS);
	for (const row of list.split("\n").filter(line => line.startsWith("|"))) {
		const license = row.split("|").at(-2)!.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").trim();
		for (const [, url] of row.split("|").slice(1, -2).join("|").matchAll(/\]\((https:\/\/[^)]+)\)/g)) if (!origins.has(url!)) origins.set(url!, license);
	}
	origins.set("https://github.com/evanw/esbuild", "MIT");
	components.push(...(await mapParallel([...origins], async ([url, license]): Promise<Component | null> => {
		const npm = /^https:\/\/(?:www\.)?npmjs\.com\/package\/(.+)$/.exec(url)?.[1];
		if (npm) return [...fallbacks].some(id => id.startsWith(`${npm}@`)) ? null : readNpmPackage("移植元", npm, "latest");
		const crate = /^https:\/\/crates\.io\/crates\/([^/]+)$/.exec(url)?.[1];
		if (crate) {
			const {crate: {max_version: latest}} = await (await fetch(`https://crates.io/api/v1/crates/${crate}`, {headers: {"User-Agent": "collect-licenses"}})).json() as {crate: {max_version: string}};
			return {...await readCrate("移植元", crate, latest, license), version: ""};
		}
		const [, owner, repository, folder = ""] = /^https:\/\/github\.com\/([^/]+)\/([^/]+)(?:\/(?:tree|blob)\/[^/]+\/([^#]+))?/.exec(url) ?? [];
		if (!owner || !repository || pinned.has(repository.toLowerCase()) || LISTED_ELSEWHERE.has(repository.toLowerCase())) return null;
		return {group: "移植元", name: folder.startsWith("packages/") ? folder.split("/").at(-1)! : repository, version: "", license, source: url, texts: await findRepositoryLicense(`${owner}/${repository}`, folder.replace(/\/[^/]*\.\w+$/, ""))};
	})).filter(component => component !== null));
	return mapParallel(components, async component => {
		const url = component.texts.length === 0 ? TEXT_SOURCES[component.name] : undefined;
		const text = url ? await requestText(url) : null;
		return text === null ? component : {...component, texts: [text]};
	});
}

/** 一覧の表。原文の番号は、LICENSES.txt の見出しと揃える。 */
function renderList(version: string, components: readonly Component[], numbers: ReadonlyMap<string, number>): string {
	const groups = [...new Set(components.map(({group}) => group))];
	const rows = (group: string) => components.filter(component => component.group === group).map(({name, version, license, source, texts}) =>
		`| [${name}](${source}) | ${version.length === 40 ? version.slice(0, 12) : version} | ${license.replaceAll("|", "\\|")} | ${[...new Set(texts.map(text => numbers.get(textKey(text))))].join("、")} |`);
	return `# 同梱しているソフトウェアの一覧

Bun ${version} の実行ファイルに入っている、第三者のソフトウェアと移植元です。「原文」は [LICENSES.txt](LICENSES.txt) の番号です。

${groups.map(group => `## ${group}\n\n| 名前 | バージョン | ライセンス | 原文 |\n|---|---|---|---|\n${rows(group).join("\n")}\n`).join("\n")}`;
}

/** 空白と改行だけが違う原文は、同じものとして1つにまとめる。 */
function textKey(text: string): string {
	return text.replace(/\s+/g, " ").trim();
}

const version = (JSON.parse(fs.readFileSync(path.join(RUNNER_DIR, "../package.json"), "utf8")) as {packageManager: string}).packageManager.replace("bun@", "");
const output = path.join(RUNNER_DIR, "release/licenses");
const work = fs.mkdtempSync(path.join(os.tmpdir(), "collect-licenses-"));
try {
	const bun = path.join(work, "bun");
	checkoutBun(version, bun);
	const components = await collect(version, bun);
	const numbers = new Map<string, number>();
	const sections: string[] = [];
	for (const {name, texts} of components) {
		if (texts.length === 0) missing.push(`${name}: no license text`);
		for (const text of texts) {
			const key = textKey(text);
			if (numbers.has(key)) continue;
			numbers.set(key, numbers.size + 1);
			const users = components.filter(component => component.texts.some(other => textKey(other) === key)).map(({name, version}) => `${name}${version && ` ${version}`}`);
			sections.push(`${"=".repeat(80)}\n[${numbers.size}] ${[...new Set(users)].join(", ")}\n${"=".repeat(80)}\n\n${text.replace(/\r\n?/g, "\n").replace(/[ \t\f]+$/gm, "").trim()}\n`);
		}
	}
	fs.mkdirSync(output, {recursive: true});
	fs.writeFileSync(path.join(output, "COMPONENTS.md"), renderList(version, components, numbers));
	fs.writeFileSync(path.join(output, "LICENSES.txt"), sections.join("\n"));
	console.log(`Bun ${version}: ${components.length} 個の部品と ${numbers.size} 個の原文を ${output} に書き出した。`);
} finally {
	fs.rmSync(work, {recursive: true, force: true});
}
for (const message of missing) console.error(`要確認  ${message}`);
process.exit(missing.length > 0 ? 1 : 0);
