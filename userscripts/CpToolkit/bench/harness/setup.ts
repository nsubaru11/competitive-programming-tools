import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import {BENCH, SCRIPTS, WORK} from "./paths.ts";
import type {LockRequire} from "./types.ts";

const lock: {legacy: Array<{id: string; group: string; url: string; pinned?: string; sha256: string}>; requires: LockRequire[]} = JSON.parse(readFileSync(join(BENCH, "legacy.lock.json"), "utf8"));
/** 計測の手順と `@include` の判定（userscript.ts）を確かめた版。配布元は最新版しか返さないので、違うときは知らせる。 */
const TESTED_TAMPERMONKEY = "5.5.1";
const flags = new Set(process.argv.slice(2));
const ext = join(WORK, "tm-ext");
const get = async (url: string) => {
	const res = await fetch(url, {signal: AbortSignal.timeout(120000)});
	if (!res.ok) throw new Error(url + ": HTTP " + res.status);
	return Buffer.from(await res.arrayBuffer());
};

async function verified(entry: {url: string; pinned?: string; sha256: string}) {
	const bytes = await get(entry.pinned ?? entry.url);
	if (createHash("sha256").update(bytes).digest("hex") !== entry.sha256) {
		throw new Error("SHA-256 が一致しません: " + entry.url);
	}
	return bytes;
}

function replaceDirectory(staged: string, target: string): void {
	const previous = target + ".previous-" + Date.now();
	if (existsSync(target)) renameSync(target, previous);
	try {
		renameSync(staged, target);
	} catch (error) {
		if (existsSync(previous)) renameSync(previous, target);
		throw error;
	}
}

mkdirSync(WORK, {recursive: true});
const staging = mkdtempSync(join(WORK, "setup-"));
try {
	if (!flags.has("--core-only")) {
		const scripts = join(staging, "scripts");
		for (const folder of ["legacy-nsubaru", "legacy-public", "requires"]) mkdirSync(join(scripts, folder), {recursive: true});
		for (const script of lock.legacy) {
			writeFileSync(join(scripts, "legacy-" + script.group, script.id + ".user.js"), await verified(script));
			console.log("照合済み: " + script.id);
		}
		for (const entry of lock.requires) writeFileSync(join(scripts, "requires", entry.file), await verified(entry));
		replaceDirectory(scripts, SCRIPTS);
	}
	if (!existsSync(join(ext, "manifest.json")) || flags.has("--refresh-tampermonkey")) {
		const stageExt = join(staging, "tm-ext");
		const crx = join(staging, "tampermonkey.crx");
		writeFileSync(crx, await get("https://clients2.google.com/service/update2/crx?response=redirect&prodversion=131.0&acceptformat=crx2,crx3&x=id%3Ddhdgffkkebhmkfjojejmpbldmpobfkfo%26uc"));
		mkdirSync(stageExt);
		try {
			execFileSync("unzip", ["-qo", crx, "-d", stageExt], {stdio: "ignore"});
		} catch (error) {
			if ((error as {status?: number}).status !== 1) throw error;
		}
		const manifest = JSON.parse(readFileSync(join(stageExt, "manifest.json"), "utf8"));
		if (!manifest.version || !manifest.background?.service_worker) throw new Error("Tampermonkey の展開結果を確認できません");
		replaceDirectory(stageExt, ext);
	}
	const {version} = JSON.parse(readFileSync(join(ext, "manifest.json"), "utf8"));
	console.log("Tampermonkey " + version);
	if (version !== TESTED_TAMPERMONKEY) {
		console.warn(`確かめた版（${TESTED_TAMPERMONKEY}）と違います。過去の報告の値とは比べず、比べる版をすべてこの環境で測ってください（README.md の「準備」を参照）。`);
	}
} finally {
	rmSync(staging, {recursive: true, force: true});
}
