// UserScript のメタデータを読み、ページの URL に当てはまるかを判定する。
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {basename, join} from "node:path";
import {SCRIPTS} from "./paths.ts";
import {readSuite} from "./equivalent.ts";
import type {LockRequire, Userscript} from "./types.ts";

export function parseUserscript(path: string): Userscript {
	const code = readFileSync(path, "utf8");
	const header = /\/\/\s*==UserScript==([\s\S]*?)\/\/\s*==\/UserScript==/.exec(code);
	if (!header) throw new Error(`no UserScript header: ${path}`);
	const meta: Record<string, string | string[]> = {match: [], include: [], exclude: [], require: [], grant: [], "run-at": "document-idle"};
	for (const line of header[1].split("\n")) {
		const m = /^\s*\/\/\s*@(\S+)\s*(.*?)\s*$/.exec(line);
		if (!m) continue;
		const [, key, value] = m;
		const current = meta[key];
		if (Array.isArray(current)) current.push(value);
		else meta[key] = value;
	}
	return {
		id: basename(path).replace(/\.user\.js$/, ""),
		name: meta.name as string,
		version: (meta.version as string | undefined) ?? "0",
		runAt: (meta["run-at"] as string) || "document-idle",
		match: meta.match as string[],
		include: meta.include as string[],
		exclude: meta.exclude as string[],
		require: meta.require as string[],
		grant: meta.grant as string[],
		code,
	};
}

/** @match / @include の glob を正規表現にする。Tampermonkey と同じく `*` は任意の文字列。 */
function globToRegExp(glob: string): RegExp {
	let pattern = glob.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
	pattern = pattern.replace(/^\.\*:\/\//, "https?://");
	return new RegExp(`^${pattern}$`);
}

/**
 * @include と @exclude は `/…/` で囲むと正規表現になる。Tampermonkey 5.5.1 で確かめた挙動に合わせ、
 * 大文字小文字を区別せず部分一致で判定する。`/…/i` のようなフラグの指定は正規表現として扱わない。
 */
function ruleToRegExp(rule: string): RegExp {
	const regex = /^\/(.+)\/$/.exec(rule);
	return regex ? new RegExp(regex[1], "i") : globToRegExp(rule);
}

export function matchesUrl(script: Pick<Userscript, "match" | "include" | "exclude">, url: string): boolean {
	const urlNoHash = url.split("#")[0];
	const patterns = [...script.match.map(globToRegExp), ...script.include.map(ruleToRegExp)];
	const excludes = script.exclude.map(ruleToRegExp);
	return patterns.some((re) => re.test(urlNoHash)) && !excludes.some((re) => re.test(urlNoHash));
}

const REQUIRE_DIR = join(SCRIPTS, "requires");

const lock: {requires: LockRequire[]} = JSON.parse(readFileSync(new URL("../legacy.lock.json", import.meta.url), "utf8"));

export function loadRequire(url: string): string {
	const equivalent = process.env.BENCH_EQUIVALENT_DIR;
	const entries: Array<{url: string; id?: string; file?: string; sha256: string}> = equivalent ? readSuite(join(equivalent, "suite.json")).suite.requires : lock.requires;
	const entry = entries.find((r) => r.url === url);
	if (!entry) throw new Error("@require がロックにありません: " + url);
	const bytes = readFileSync(equivalent ? join(equivalent, entry.id + ".user.js") : join(REQUIRE_DIR, entry.file as string));
	if (createHash("sha256").update(bytes).digest("hex") !== entry.sha256) {
		throw new Error("@require の SHA-256 が一致しません: " + url);
	}
	return bytes.toString("utf8");
}
