import {describe, expect, spyOn, test} from "bun:test";
import {analyze} from "./analyze";
import {generateInput} from "./generate";
import {parseInput} from "./input";
import {atcoderPage} from "./pages";
import {shrinkInput} from "./shrink";
import {formatSpec, parseSpec, type Spec} from "./spec";

function read(format: string | string[], clauses: string[], input: string): Spec {
	return analyze("atcoder", {format: typeof format === "string" ? [format] : format, clauses, samples: [{input}], fetched: true});
}

/** 制約を直接確かめるため、生成した入力を再び parseInput で分解しない。 */
function generated(spec: Spec, count = 20): string[] {
	expect(spec.unreflected).toEqual([]);
	const saved = parseSpec(formatSpec(spec));
	return Array.from({length: count}, (_, i) => generateInput(saved, i + 1).trim());
}

const invalid = (spec: Spec, input: string) => expect(parseInput(spec, input)).toHaveProperty("error");
const numbers = (line: string) => line.split(/\s+/).map(Number);

describe("制約と入力形式の対応", () => {
	test("Library Checker で数え上げる対象と入力の非空条件を区別する", () => {
		const check = (prose: string) => analyze("libraryChecker", {
			prose, format: ["N"], clauses: ["$1 <= N <= 10$"], samples: [{input: "3"}], fetched: true,
		}).unreflected;
		expect(check("空でない部分集合の個数を求めます。")).toEqual([]);
		expect(check("Count the non-empty subsequences.")).toEqual([]);
		expect(check("操作の直前に集合が空でない。")).not.toEqual([]);
		expect(check("空でない集合が与えられます。")).not.toEqual([]);
		expect(check("The queue is not empty.")).not.toEqual([]);
	});

	test("木、連結、単純グラフを端点の上限だけで二部グラフにしない", () => {
		for (const condition of ["木", "連結", "単純"]) {
			const spec = read("N\nu_1 v_1\n:\nu_{N-1} v_{N-1}", [
				"$3 <= N <= 3$", "$1 <= u_i <= N-1$", "$1 <= v_i <= N$", "与えられるグラフは" + condition,
			], "3\n1 2\n2 3");
			expect(spec.unreflected.join(" ")).toContain("graph");
			invalid({...spec, unreflected: []}, "3\n2 2\n1 3");
		}
	});

	test("別々の行の配列でも同じ添字の組を重複させない", () => {
		const format = "N\nL_1 ... L_N\nR_1 ... R_N";
		const clauses = ["$1 <= L_i,R_i <= 2$", "$(L_i,R_i)$ はすべて相異なる"];
		const spec = read(format, ["$2 <= N <= 4$", ...clauses], "2\n1 1\n1 2");
		invalid(spec, "2\n1 1\n2 2");
		for (const text of generated(spec)) {
			const [n, ...values] = numbers(text);
			const keys = values.slice(0, n).map((v, i) => [v, values[n + i]].join(","));
			expect(new Set(keys).size).toBe(n);
		}
		const impossible = read(format, ["$5 <= N <= 5$", ...clauses], "5\n1 2 1 2 1\n1 1 2 2 1");
		expect(impossible.unreflected).not.toEqual([]);
		expect(() => generateInput({...impossible, unreflected: []}, 1)).toThrow();
	});

	test("同じ行にある値の関係と全要素の相異を区別できなければ保留する", () => {
		const spec = read("N\nL_1 R_1\n:\nL_N R_N", [
			"$2 <= N <= 2$", "$1 <= L_i,R_i <= 4$", "$L_i,R_i$ はすべて相異なる",
		], "2\n1 2\n3 4");
		expect(spec.unreflected).not.toEqual([]);
	});

	test("ABC448 E の先頭の数字を生成と縮小の両方で守る", async () => {
		const spec = read("K M\nc_1 l_1\n:\nc_K l_K", [
			"$1 <= K,M <= 100$", "$c_i$ は $0,1,2,3,4,5,6,7,8,9$ いずれかの数字", "$1 <= l_i <= 100$", "$c_1 != 0$",
		], "2 7\n1 4\n2 3");
		invalid(spec, "2 7\n0 4\n2 3");
		const texts = generated(spec, 100);
		for (const text of texts) expect(text.split("\n")[1]).toMatch(/^[1-9] /);
		const best = await shrinkInput(spec, texts[0]!, async text => {
			expect(text.split("\n")[1]).toMatch(/^[1-9] /);
			return true;
		});
		expect(best.split("\n")[1]).toMatch(/^[1-9] /);
	});

	test("0 始まりの行の添字で範囲と固定値を検査する", () => {
		const spec = read("N\nA_0\n:\nA_{N-1}", ["$2 <= N <= 5$", "$0 <= A_i <= i$", "$A_1 = 1$"], "2\n0\n1");
		invalid(spec, "2\n1\n1");
		invalid(spec, "2\n0\n0");
		for (const text of generated(spec)) {
			const [, ...values] = numbers(text);
			expect(values[1]).toBe(1);
			expect(values.every((x, i) => x <= i)).toBe(true);
		}
	});

	test("添字の範囲がいくつも並ぶ注記を、閉じていなくてもすぐに読み終える", () => {
		const note = `(${Array.from({length: 24}, () => "1 <= i <= N").join(", ")}`;
		const unreflected = (text: string) => read("N\nA_1 ... A_N", ["$1 <= N <= 5$", `$1 <= A_i <= 9$ $${text}$`], "2\n3 4").unreflected;
		expect(unreflected(`${note})`)).toEqual([]);
		const startedAt = performance.now();
		expect(unreflected(note)).not.toEqual([]);
		expect(performance.now() - startedAt).toBeLessThan(1000);
	});

	test("逆順の配列は末尾を添字 1 とする", () => {
		const spec = read("N\nA_N A_{N-1} ... A_1", ["$3 <= N <= 5$", "$0 <= A_i <= i$", "$A_1 = 0$"], "3\n3 2 0");
		invalid(spec, "3\n0 1 1");
		for (const text of generated(spec)) expect(text.endsWith(" 0")).toBe(true);
	});

	test("詰めて書く数列でも先頭の条件を守る", () => {
		const spec = read("N\nb_0b_1 ... b_{N-1}", ["$2 <= N <= 5$", "$0 <= b_i <= 1$", "$b_0 = 1$"], "3\n100");
		invalid(spec, "3\n001");
		for (const text of generated(spec)) expect(text.split("\n")[1]).toMatch(/^1[01]+$/);
	});

	test("2 個ずつ並ぶ数列の重複は列をまたいで調べる", () => {
		const spec = read("N\nA_1 A_2\nA_3 A_4\n:\nA_{2N-1} A_{2N}", [
			"$2 <= N <= 2$", "$1 <= A_i <= 4$", "$A_1, ..., A_{2N}$ はすべて相異なる",
		], "2\n1 2\n3 4");
		invalid(spec, "2\n3 4\n4 2");
		for (const text of generated(spec)) expect(new Set(numbers(text).slice(1)).size).toBe(4);
	});

	test("単一の文字列の中の出現回数を数える", () => {
		const spec = read("S", ["$S$ は A と B からなる長さ $3$ の文字列", "A は $S$ にちょうど $1$ つ存在する"], "ABB");
		invalid(spec, "BBB");
		invalid(spec, "AAB");
		for (const text of generated(spec)) expect(text.match(/A/g)).toHaveLength(1);
	});
});

describe("複数ケースの制約", () => {
	test("ARC200 C の使用済みの値を次のケースに引き継がない", () => {
		const spec = read(["T", "N\nL_1 R_1\n:\nL_N R_N"], [
			"$2 <= T <= 2$", "$1 <= N <= 3$", "$1 <= L_i < R_i <= 2*N$",
			"$L_1,...,L_N,R_1,...,R_N$ は全て互いに異なる",
		], "2\n1\n1 2\n1\n1 2");
		invalid(spec, "2\n2\n1 2\n2 4\n1\n1 2");
		for (const text of generated(spec)) {
			const [t, ...rows] = text.split("\n");
			expect(t).toBe("2");
			for (let i = 0; i < 2; i++) {
				const n = Number(rows.shift());
				const pairs = rows.splice(0, n).map(numbers);
				expect(pairs.every(([l, r]) => l < r)).toBe(true);
				expect(new Set(pairs.flat()).size).toBe(2 * n);
			}
			expect(rows).toHaveLength(0);
		}
	});

	test("最初のケースの積も検査し、厳密な不等号を維持する", () => {
		const spec = read(["T", "H W"], ["$2 <= T <= 2$", "$1 <= H,W <= 4$", "$1 < H*W < 4$"], "2\n1 2\n3 1");
		invalid(spec, "2\n2 3\n1 2");
		invalid(spec, "2\n1 1\n1 2");
		invalid(spec, "2\n1 2\n2 2");
		for (const text of generated(spec)) {
			for (const row of text.split("\n").slice(1)) {
				const [h, w] = numbers(row);
				expect([2, 3]).toContain(h * w);
			}
		}
	});

	test("各ケースの総和の下限と上限を守る", () => {
		const spec = read(["T", "N\nA_1 ... A_N"], [
			"$2 <= T <= 2$", "$2 <= N <= 3$", "$0 <= A_i <= 1$", "$1 <= \\sum_{i=1}^N A_i <= 2$",
		], "2\n2\n1 1\n2\n1 0");
		invalid(spec, "2\n2\n0 0\n2\n1 0");
		for (const text of generated(spec)) {
			const lines = text.split("\n");
			for (const i of [2, 4]) expect([1, 2]).toContain(numbers(lines[i]!).reduce((a, b) => a + b));
		}
	});

	test("ABC454 D の 2 つの文字列の長さを全ケースで合算する", () => {
		const spec = read(["T", "A\nB"], [
			"$2 <= T <= 2$", "$A,B$ は x と y からなる長さ $1$ 以上 $3$ 以下の文字列",
			"全てのテストケースに対する $|A| + |B|$ の総和は $6$ 以下",
		], "2\nxx\nx\nx\nxx");
		invalid(spec, "2\nxx\nxx\nxx\nx");
		for (const text of generated(spec)) expect(text.split("\n").slice(1).join("").length).toBeLessThanOrEqual(6);
	});

	test("0 始まりのクエリの番号を範囲に使う", () => {
		const spec = read(["Q\nQuery_0\n:\nQuery_{Q-1}", "0 x", "1 y"], ["$2 <= Q <= 4$", "$0 <= x,y <= i$"], "2\n0 0\n1 1");
		invalid(spec, "2\n0 1\n1 1");
		for (const text of generated(spec)) {
			text.split("\n").slice(1).forEach((row, i) => expect(numbers(row)[1]).toBeLessThanOrEqual(i));
		}
	});
});

describe("値の範囲と縮小", () => {
	test("0 始まりの順列を生成する", () => {
		const spec = read("N\nP_0 P_1 ... P_{N-1}", ["$2 <= N <= 5$", "$P$ は $(0,1,...,N-1)$ の順列"], "3\n2 0 1");
		invalid(spec, "3\n1 2 3");
		for (const text of generated(spec)) {
			const [n, ...values] = numbers(text);
			expect(values.sort()).toEqual(Array.from({length: n}, (_, i) => i));
		}
	});

	test("素数どうしの相異と選択肢の素数条件を守る", () => {
		const pair = read("P Q", ["$2 <= P,Q <= 5$", "$P,Q$ は相異なる素数"], "2 3");
		invalid(pair, "5 5");
		for (const text of generated(pair)) {
			const [p, q] = numbers(text);
			expect(p).not.toBe(q);
			expect([2, 3, 5]).toContain(p);
			expect([2, 3, 5]).toContain(q);
		}
		const choice = read("N", ["$N$ は $1$ または $2$", "$N$ は素数"], "2");
		invalid(choice, "1");
		for (const text of generated(choice)) expect(text).toBe("2");
	});

	test("合成数と丸め誤差で範囲外になる整数を受け付けない", () => {
		const prime = read("P", ["$2 <= P <= 10^{18}$", "$P$ は素数"], "2");
		invalid(prime, "100000000000002");
		const large = read("X", ["$10^{18}+1 <= X <= 10^{18}+8$"], "1000000000000000001");
		expect(large.unreflected).not.toEqual([]);
		invalid(large, "1000000000000000000");
	});

	test("数字列と大きな単独の値を要素数として走査しない", async () => {
		const spec = read("S X", ["$S$ は数字からなる長さ $19$ の文字列", "$1 <= X <= 10^9$"], "9789993951381126407 1000000000");
		expect(spec.unreflected).toEqual([]);
		const input = "9789993951381126407 1000000000\n";
		// 走査の不具合が戻ってもテスト自体は停止できるようにする。
		const clone = globalThis.structuredClone;
		let copies = 0;
		using guard = spyOn(globalThis, "structuredClone").mockImplementation(value => {
			if (++copies > 20) throw new Error("too many shrink candidates");
			return clone(value);
		});
		let calls = 0;
		const best = await shrinkInput(spec, input, async () => {
			calls++;
			return false;
		}, 1);
		expect(calls).toBe(1);
		expect(best).toBe(input);
		// 長さの上限 X が大きくても、X 個の文字があるわけではない。
		const bounded = read("X\nS", ["$1 <= X <= 10^9$", "$S$ は数字からなる長さ $1$ 以上 $X$ 以下の文字列"], "1000000000\n1");
		expect(bounded.unreflected).toEqual([]);
		await shrinkInput(bounded, "1000000000\n1\n", async () => false, 1);
	});
});

test("二部グラフと明記されたときだけ単純性を左右の組の重複として扱う", () => {
	const problem = {
		format: ["L R M\na_1 b_1\n:\na_M b_M"],
		clauses: ["$1 <= L,R,M <= 5$", "$1 <= a_i <= L$", "$1 <= b_i <= R$", "多重辺は存在しない"],
		prose: "二部グラフが与えられます。", samples: [{input: "2 3 2\n1 1\n1 2"}], fetched: true,
	};
	const spec = analyze("libraryChecker", problem);
	expect(spec.unreflected).toEqual([]);
	invalid(spec, "2 3 2\n1 1\n1 1");
	const connected = analyze("libraryChecker", {...problem, clauses: [...problem.clauses, "グラフは連結"]});
	expect(connected.unreflected.join(" ")).toContain("graph");
	const question = analyze("libraryChecker", {...problem, prose: "二部グラフかどうか判定する。"});
	expect(question.unreflected).not.toEqual([]);
});

test("本文にだけ順列と書かれている入力を普通の配列として生成しない", () => {
	const page = atcoderPage([
		"<h3>問題文</h3><p>長さ <var>N</var> の順列 <var>A</var> が与えられます。</p>",
		"<h3>制約</h3><ul><li><var>3 ≤ N ≤ 5</var></li><li><var>1 ≤ A_i ≤ N</var></li></ul>",
		"<h3>入力</h3><pre><var>N</var>\n<var>A_1</var> ... <var>A_N</var></pre>",
		"<h3>入力例 1</h3><pre>3\n1 2 3\n</pre><h3>出力例 1</h3><pre>6\n</pre>",
	].join(""));
	expect(analyze("atcoder", page).unreflected.join(" ")).toContain("permutation");
	page.clauses.push("$A$ は $(1,...,N)$ の順列");
	expect(analyze("atcoder", page).unreflected).toEqual([]);
});

test("先頭ケースの異なる配列どうしの重複と文字列の長さも検査する", () => {
	const arrays = read(["T", "N\nA_1 ... A_N\nB_1 ... B_N"], [
		"$2 <= T <= 2$", "$1 <= N <= 2$", "$1 <= A_i,B_i <= 6$", "$A_1,...,A_N,B_1,...,B_N$ はすべて異なる",
	], "2\n1\n1\n2\n1\n1\n2");
	expect(arrays.unreflected).toEqual([]);
	invalid(arrays, "2\n1\n2\n2\n1\n1\n2");
	const strings = read(["T", "A\nB"], [
		"$2 <= T <= 2$", "$A,B$ は x と y からなる文字列", "$1 <= |A|=|B| <= 4$",
	], "2\nx\ny\nxx\nyy");
	expect(strings.unreflected).toEqual([]);
	invalid(strings, "2\nxx\ny\nxx\nyy");
});

test("長さが行ごとに付く場合は行をまたいで足す", () => {
	const spec = read("N\nL_1 A_{1,1} ... A_{1,L_1}\n:\nL_N A_{N,1} ... A_{N,L_N}", [
		"$2 <= N <= 2$", "$1 <= L_i <= 2$", "$1 <= A_{i,j} <= 5$", "$\\sum_{i=1}^N L_i <= 3$",
	], "2\n1 2\n2 3 4");
	expect(spec.unreflected).toEqual([]);
	invalid(spec, "2\n2 1 2\n2 3 4");
});

test("積の式の max(y) は各ケースの列全体を参照する", () => {
	const spec = read(["T", "M K\nx_1 y_1\n:\nx_M y_M"], [
		"$2 <= T <= 2$", "$2 <= M <= 3$", "$1 <= K,x_i,y_i <= 4$", "$M * max(K, max(y))^2 <= 18$",
	], "2\n2 1\n1 3\n2 2\n2 1\n2 1\n1 2");
	invalid(spec, "2\n2 1\n1 4\n2 2\n2 1\n2 1\n1 2");
	for (const text of generated(spec)) {
		const [, ...rows] = text.split("\n");
		for (let t = 0; t < 2; t++) {
			const [m, k] = numbers(rows.shift()!);
			const y = rows.splice(0, m).map(row => numbers(row)[1]);
			expect(m * Math.max(k, ...y) ** 2).toBeLessThanOrEqual(18);
		}
	}
});
