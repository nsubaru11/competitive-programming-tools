import {describe, expect, test} from "bun:test";
import {judges} from "@catalog/judges";
import {defaultRunnerOrder, languageCatalog, libraries, runnerCatalog} from "@catalog/tables";
import en from "@data/i18n/en.yaml";
import ja from "@data/i18n/ja.yaml";
import {commentSyntaxOf, resolveFamily} from "@domain/execution/language";
import {features} from "@app/registry";

// 形の検査は tsc が行う。ここでは型で表現できない内容を検査する。

describe("judges", () => {
	test("ID が重複していない", () => {
		const ids = judges.map(({id}) => id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	test("ルートは正しい正規表現である", () => {
		for (const {routes} of judges) {
			for (const pattern of Object.values(routes)) {
				expect(() => new RegExp(pattern)).not.toThrow();
			}
		}
	});

	test("@match は https の URL で、パスを持つ", () => {
		for (const {matches} of judges) {
			for (const pattern of matches) {
				expect(pattern).toMatch(/^https:\/\/[^/]+\/.*$/);
			}
		}
	});

	test("メニューのセレクタは正しい", () => {
		for (const {navigationLists} of judges) {
			for (const selector of navigationLists) {
				expect(() => document.querySelector(selector)).not.toThrow();
			}
		}
	});
});

describe("languages", () => {
	const {comments, families} = languageCatalog;

	test("コメントの書き方は単一行か、複数行の両端のどちらかを持つ", () => {
		for (const {line, open, close} of Object.values(comments)) {
			expect(open === undefined).toBe(close === undefined);
			expect(line !== undefined || open !== undefined).toBe(true);
		}
	});

	test("言語が指すコメントの書き方が存在する", () => {
		for (const {comment} of families) {
			if (comment !== undefined) expect(comments[comment]).toBeDefined();
		}
	});

	test("コメントの書き方の正規表現が正しい", () => {
		for (const {preamble, trailer} of Object.values(comments)) {
			expect(() => new RegExp(preamble ?? "")).not.toThrow();
			expect(() => new RegExp(trailer ?? "")).not.toThrow();
		}
	});

	test("主な言語の表記からコメントの書き方を引ける", () => {
		const lineOf = (label: string) => {
			const family = resolveFamily(languageCatalog, label);
			return family ? commentSyntaxOf(languageCatalog, family)?.line : undefined;
		};
		expect(lineOf("Java (OpenJDK 24.0.2)")).toBe("//");
		expect(lineOf("C++ 23 (gcc 15.2.0)")).toBe("//");
		expect(lineOf("Python (CPython 3.13.7)")).toBe("#");
		expect(lineOf("Rust (rustc 1.89.0)")).toBe("//");
		expect(lineOf("Text (cat 9.4)")).toBeUndefined();
	});
});

describe("libraries", () => {
	test("公開サーバーは、対応するすべての言語に表示する版を持つ", () => {
		for (const {compilers, names} of runnerCatalog.servers) {
			expect(Object.keys(names).toSorted()).toEqual(Object.keys(compilers).toSorted());
		}
	});

	test("ページへ読み込むファイルは版を固定し、integrity を持つ", () => {
		const resources = [...Object.values(libraries), {
			url: runnerCatalog.pyodide.baseUrl,
			integrity: runnerCatalog.pyodide.integrity,
		},
			{url: runnerCatalog.browser.typescript.url, integrity: runnerCatalog.browser.typescript.integrity},
			{url: runnerCatalog.browser.ruby.scriptUrl, integrity: runnerCatalog.browser.ruby.scriptIntegrity},
			{url: runnerCatalog.browser.ruby.wasmUrl, integrity: runnerCatalog.browser.ruby.wasmIntegrity},
		];
		for (const {url, integrity} of resources) {
			expect(url).toMatch(/^https:\/\//);
			// npm の版番号か、GitHub のコミットの完全な SHA。ブランチ名やタグは中身が変わりうる
			expect(url).toMatch(/@\d|@[0-9a-f]{40}\/|\/v\d/);
			expect(integrity).toMatch(/^sha384-[A-Za-z0-9+/]{64}$/);
		}
	});
});

describe("サイトごとの既定の順", () => {
	test("サイトの順があればそれを使い、無い言語とサイトは共通の順にする", () => {
		expect(defaultRunnerOrder("java", "aoj")[1]).toBe("judge0");
		expect(defaultRunnerOrder("java", "atcoder")).toEqual(defaultRunnerOrder("java"));
		expect(defaultRunnerOrder("cpp", "aoj")).toEqual(defaultRunnerOrder("cpp"));
	});

	test("サイトと言語は、対応するものだけを書く", () => {
		const families = new Set(languageCatalog.families.map(({id}) => id));
		for (const [site, orders] of Object.entries(runnerCatalog.siteDefaults)) {
			expect(judges.map(({id}) => String(id))).toContain(site);
			for (const family of Object.keys(orders)) expect(families).toContain(family);
		}
	});
});

describe("i18n", () => {
	test("日本語と英語のキーが一致する", () => {
		expect(Object.keys(en).sort()).toEqual(Object.keys(ja).sort());
	});

	test("空の文言がない", () => {
		for (const message of [...Object.values(ja), ...Object.values(en)]) {
			expect(String(message).trim()).not.toBe("");
		}
	});
});

describe("features", () => {
	test("ID が重複していない", () => {
		const ids = features.map(({id}) => id);
		expect(new Set(ids).size).toBe(ids.length);
	});
});
