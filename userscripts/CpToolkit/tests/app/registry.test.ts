import {describe, expect, test} from "bun:test";
import {features} from "../../src/app/registry";

describe("機能の一覧", () => {
	// 設定画面は登録順に表示する
	test.each(["README.md", "README.en.md"])("登録順は %s の機能一覧と同じ。Local Runner は一覧の外で、最後に置く", async (name) => {
		const readme = await Bun.file(new URL(`../../${name}`, import.meta.url)).text();
		const list = readme.slice(readme.indexOf("\n## 4."), readme.indexOf("\n## 5."));
		const documented = [...list.matchAll(/docs\/features\/([\w-]+?)(?:\.en)?\.md/g)].map((match) => match[1]!);
		expect(features.map(({id}) => id)).toEqual([...documented, "local-runner"]);
	});
});
