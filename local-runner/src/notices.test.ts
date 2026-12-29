import {expect, test} from "bun:test";
import {readFileSync} from "node:fs";
import {join} from "node:path";

const RELEASE_DIR = join(import.meta.dir, "../release");
const read = (file: string) => readFileSync(join(RELEASE_DIR, file), "utf8");

test("同梱物の表示が、配布に使う Bun のものである", () => {
	const {packageManager} = JSON.parse(readFileSync(join(import.meta.dir, "../../package.json"), "utf8")) as {packageManager: string};
	const version = packageManager.replace("bun@", "");
	// 違うときは scripts/collect-licenses.ts で作り直し、THIRD_PARTY_NOTICES.md のバージョンとリンクも直す
	expect(read("licenses/COMPONENTS.md")).toContain(`Bun ${version} の実行ファイル`);
	const linked = [...read("THIRD_PARTY_NOTICES.md").matchAll(/bun-v(\d+\.\d+\.\d+)/g)].map(([, linkedVersion]) => linkedVersion);
	expect(new Set(linked)).toEqual(new Set([version]));
});

test("LGPL のソースの場所が、一覧と同じコミットを指す", () => {
	const components = read("licenses/COMPONENTS.md");
	const sources = [...read("THIRD_PARTY_NOTICES.md").matchAll(/\((https:\/\/[^)]+\/tree\/[0-9a-f]{40})\)/g)].map(([, url]) => url!);
	expect(sources).toHaveLength(2);
	for (const source of sources) expect(components).toContain(`(${source})`);
});
