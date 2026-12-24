import {describe, expect, test} from "bun:test";
import {judges} from "@catalog/judges";
import {fillVariables, insertFooter, insertHeader, isWholeCode, replaceBlock, toComment} from "@domain/source/comment";
import {withoutPublicTypes} from "@domain/source/java-public";
import {addSnippet, EMPTY_SNIPPETS, migrateSnippets, selectedSnippet, updateSnippet} from "@domain/source/snippets";
import {localDate, problemIds, problemTitle} from "@domain/source/variables";

describe("ヘッダーとフッター", () => {
	const c = {line: "//", open: "/*", close: "*/"};
	const python = {line: "#"};
	const ocaml = {open: "(*", close: "*)"};
	const php = {line: "//", preamble: "^<\\?(php)?[^\\n]*\\n", trailer: "\\?>\\s*$"};

	test("単一行コメントを並べる。空行は記号だけにする", () => {
		expect(toComment("a\n\nb", c, "line")).toBe("// a\n//\n// b");
	});

	test("複数行コメントで囲む", () => {
		expect(toComment("a\nb", c, "block")).toBe("/*\na\nb\n*/");
	});

	test("複数行コメントがない言語では単一行コメントで書く", () => {
		expect(toComment("a", python, "block")).toBe("# a");
	});

	test("閉じる記号を含む文字列は単一行コメントで書く", () => {
		expect(toComment("a */ b", c, "block")).toBe("// a */ b");
	});

	test("単一行コメントがない言語では行ごとに囲み、書けなければ null を返す", () => {
		expect(toComment("a\nb", ocaml, "line")).toBe("(* a *)\n(* b *)");
		expect(toComment("a *) b", ocaml, "line")).toBeNull();
	});

	test("変数を置き換え、知らない名前は残す", () => {
		expect(fillVariables("{task} {x}", {task: "abc1_a"})).toBe("abc1_a {x}");
		expect(fillVariables("{constructor} {__proto__}", {})).toBe("{constructor} {__proto__}");
	});

	test("貼り付けでコード全体が置き換わったか判定する", () => {
		expect(isWholeCode("a\nb\n", "a\r\nb\r\n")).toBe(true);
		expect(isWholeCode("a\nb\n", "b")).toBe(false);
	});

	test("シェバンの後ろにヘッダーを置く", () => {
		expect(insertHeader("#!/bin/sh\necho\n", "# h\n", python)).toBe("#!/bin/sh\n# h\necho\n");
	});

	test("PHP の開始タグの後ろにヘッダーを、終了タグの前にフッターを置く", () => {
		expect(insertHeader("<?php\necho 1;\n", "// h\n", php)).toBe("<?php\n// h\necho 1;\n");
		expect(insertFooter("<?php\necho 1;\n?>\n", "// f\n", php)).toBe("<?php\necho 1;\n// f\n?>\n");
	});

	test("末尾の改行の有無によらずフッターを行の頭に置く", () => {
		expect(insertFooter("code", "// f\n", c)).toBe("code\n// f\n");
		expect(insertFooter("code\n\n", "// f\n", c)).toBe("code\n// f\n");
	});

	test("挿入した部分を置き換える。見つからなければ null を返す", () => {
		expect(replaceBlock("// a\ncode\n", "// a\n", "# a\n", false)).toBe("# a\ncode\n");
		expect(replaceBlock("x\ny\nx\n", "x\n", "z\n", true)).toBe("x\ny\nz\n");
		expect(replaceBlock("code\n", "// a\n", "", false)).toBeNull();
	});
});

describe("Java の public な型", () => {
	test("行頭から始まる型の宣言だけ public を外す", () => {
		const source = [
			"import java.util.*;",
			"public final class Main {",
			"\tpublic static void main(String[] args) {}",
			"\tpublic static final class Inner {}",
			"}",
			"final public class A {}",
			"public interface B {}",
			"public record C() {}",
			"public @interface D {}",
			"public enum E {}",
		].join("\n");
		expect(withoutPublicTypes(source)).toBe([
			"import java.util.*;",
			"final class Main {",
			"\tpublic static void main(String[] args) {}",
			"\tpublic static final class Inner {}",
			"}",
			"final class A {}",
			"interface B {}",
			"record C() {}",
			"@interface D {}",
			"enum E {}",
		].join("\n"));
	});

	test("コメント、文字列、テキストブロックの中は変えず、注釈の後の public も外す", () => {
		const source = [
			"// public class Comment {}",
			"/* public class Block {} */",
			"@SuppressWarnings(\"x\") public class Main {",
			"\tstatic String s = \"\"\"",
			"public class Foo",
			"\"\"\";",
			"\tstatic String t = \"public class Bar\";",
			"}",
			"public non-sealed class N {}",
		].join("\n");
		expect(withoutPublicTypes(source)).toBe(source.replace("@SuppressWarnings(\"x\") public class Main", "@SuppressWarnings(\"x\") class Main")
			.replace("public non-sealed", "non-sealed"));
	});

	test("文字列の中に Unicode エスケープがあっても public を外す", () => {
		const source = 'public class Main {\n\tpublic static void main(String[] a) { System.out.print("\\u00d7"); }\n}\n';
		expect(withoutPublicTypes(source)).toBe(source.replace("public class Main", "class Main"));
	});

	test("引用符と改行のエスケープも javac と同じく読む", () => {
		// '\u0022' は引用符1文字の文字リテラル。コメントの中の改行のエスケープの後ろは、コメントではなく宣言になる
		const source = "public class Main {\n\tstatic char q = '\\u0022';\n}\n// note \\u000a public class Other {}\n";
		expect(withoutPublicTypes(source)).toBe("class Main {\n\tstatic char q = '\\u0022';\n}\n// note \\u000a class Other {}\n");
	});

	test("public な型がなければ変えない", () => {
		const source = "class Main {\n\tpublic int value;\n}\n";
		expect(withoutPublicTypes(source)).toBe(source);
	});
});

describe("登録した内容", () => {
	const draft = {kind: "header", name: "", language: "all", text: "a", commentOut: true} as const;

	test("同じ種類と言語で最初に追加したものを使い、言語を指定したものを優先する", () => {
		const first = addSnippet(EMPTY_SNIPPETS, {...draft, id: "1"});
		const second = addSnippet(first, {...draft, id: "2", text: "b"});
		const java = addSnippet(second, {...draft, id: "3", language: "java", text: "j"});
		expect(selectedSnippet(java, "header", "python3")?.text).toBe("a");
		expect(selectedSnippet(java, "header", "java")?.text).toBe("j");
		expect(selectedSnippet(java, "footer", "java")).toBeNull();
	});

	test("言語を変えると、使う指定も移す", () => {
		const id = "1";
		const snippets = addSnippet(EMPTY_SNIPPETS, {...draft, id});
		const moved = updateSnippet(snippets, id, {language: "java"});
		expect(selectedSnippet(moved, "header", "java")?.id).toBe(id);
		expect(selectedSnippet(moved, "header", "cpp")).toBeNull();
	});

	test("前回の内容と同じ名前付きの保存は、二重にしない。空の前回は何も使わない", () => {
		const empty = {last: null, presets: [], tasks: {}};
		const same = migrateSnippets({
			header: {last: {text: "x", commentOut: true}, presets: [{name: "n", text: "x", commentOut: true}], tasks: {}},
			footer: {last: {text: "", commentOut: true}, presets: [{name: "m", text: "y", commentOut: true}], tasks: {}},
		});
		expect(same.items.map(({kind, name}) => [kind, name])).toEqual([["header", "n"], ["footer", "m"]]);
		expect(selectedSnippet(same, "header", "java")?.name).toBe("n");
		expect(selectedSnippet(same, "footer", "java")).toBeNull();
		expect(migrateSnippets({header: empty, footer: empty})).toEqual(EMPTY_SNIPPETS);
	});
});

describe("サイトごとの変数", () => {
	test("問題の URL から、問題とコンテストの ID を読む", () => {
		const cases: Array<[string, string, string, string]> = [
			["atcoder", "/contests/abc001/tasks/abc001_a", "abc001_a", "abc001"],
			["atcoder", "/contests/abc001/submit", "", ""],
			["codeforces", "/contest/4/problem/A", "A", "4"],
			["codeforces", "/problemset/problem/4/A", "A", "4"],
			["codeforces", "/group/x/contest/12/problem/B2", "B2", "12"],
			["codeforces", "/contest/4/submit", "", ""],
			["yukicoder", "/problems/no/9001", "9001", ""],
			["aoj", "/courses/lesson/2/ITP1/1/ITP1_1_A", "ITP1_1_A", "ITP1"],
			["aoj", "/problems/DSL_1_A", "DSL_1_A", "DSL"],
			["aoj", "/problems/0000", "0000", ""],
			["libraryChecker", "/problem/aplusb", "aplusb", ""],
		];
		for (const [judge, path, task, contest] of cases) expect([judge, path, problemIds(judge, path)]).toEqual([judge, path, {task, contest}]);
	});

	test("問題名は、サイトが付ける記号を除く", () => {
		expect(problemTitle("atcoder", "A - Welcome to AtCoder")).toBe("Welcome to AtCoder");
		expect(problemTitle("atcoder", "001 - A - B")).toBe("A - B");
		expect(problemTitle("codeforces", "A. Watermelon")).toBe("Watermelon");
		expect(problemTitle("codeforces", "B2 - Name")).toBe("Name");
		expect(problemTitle("yukicoder", " 練習  問題 ")).toBe("練習 問題");
		expect(problemTitle("libraryChecker", "A + B")).toBe("A + B");
	});

	test("日付は手元の時刻で YYYY-MM-DD にする", () => {
		expect(localDate(new Date(2026, 0, 5, 3))).toBe("2026-01-05");
	});

	test("サイトの定義にある変数の名前は、置き換えられるものだけ", () => {
		const names = ["url", "task", "contest", "title", "date"];
		for (const {id, variables} of judges) {
			if (id === "paiza") expect(variables).toBeUndefined();
			else expect(variables?.every(name => names.includes(name))).toBe(true);
		}
	});

	test("Codeforces の、末尾に記号が重なった URL の内容を引き継ぐ", () => {
		const body = {text: "x", commentOut: true};
		const empty = {last: null, presets: [], tasks: {}};
		const migrated = migrateSnippets({header: {...empty, tasks: {"https://codeforces.com/problemset/problem/4/A#A": body}}, footer: empty});
		expect(Object.keys(migrated.overrides.header)).toEqual(["https://codeforces.com/problemset/problem/4/A"]);
	});
});
