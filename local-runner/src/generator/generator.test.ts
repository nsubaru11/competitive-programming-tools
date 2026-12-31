import {describe, expect, test} from "bun:test";
import {analyze} from "./analyze";
import {generateInput} from "./generate";
import {parseInput} from "./input";
import {aojPage, codeforcesPage, libraryCheckerPage, type ProblemText, yukicoderPage} from "./pages";
import {shrinkInput} from "./shrink";
import {formatSpec, parseSpec, type Spec} from "./spec";
import {targetOf} from "./target";

const japanese = (format: string[], clauses: string[], samples: string[] = []): ProblemText =>
	({format, clauses, samples: samples.map(input => ({input}))});

const lines = (text: string) => text.replace(/\n$/, "").split("\n");
const numbers = (line: string) => line.split(" ").map(Number);

/** 読み取れていることを確かめてから、いくつかのシードで入力を作る。 */
function inputs(spec: Spec, count = 50): string[] {
	expect(spec.unreflected).toEqual([]);
	return Array.from({length: count}, (_, i) => {
		const input = generateInput(spec, i + 1);
		expect(parseInput(spec, input)).not.toHaveProperty("error");
		return input;
	});
}

describe("analyze", () => {
	test("順列とその制約を読む", () => {
		const spec = analyze("atcoder", japanese(["$N$\n$P_1$ $P_2$ $\\ldots$ $P_N$\n"], [
			"$1 \\leq N \\leq 2 \\times 10^5$", "$(P_1, \\dots, P_N)$ は $(1, \\dots, N)$ の順列",
		], ["3\n2 3 1\n"]));
		for (const input of inputs(spec)) {
			const [n, values] = lines(input);
			expect(numbers(values!).toSorted((a, b) => a - b)).toEqual(Array.from({length: Number(n)}, (_, i) => i + 1));
		}
	});

	test("木を読む", () => {
		const spec = analyze("atcoder", japanese(["$N$\n$u_1$ $v_1$\n$\\vdots$\n$u_{N-1}$ $v_{N-1}$\n"], [
			"$2 \\leq N \\leq 100$", "$1 \\leq u_i, v_i \\leq N$", "与えられるグラフは木",
		]));
		for (const input of inputs(spec)) {
			const [first, ...edges] = lines(input);
			const parent = Array.from({length: Number(first) + 1}, (_, i) => i);
			const find = (x: number): number => parent[x] === x ? x : find(parent[x]!);
			expect(edges).toHaveLength(Number(first) - 1);
			for (const edge of edges) {
				const [u, v] = numbers(edge);
				expect(find(u!)).not.toBe(find(v!));
				parent[find(u!)] = find(v!);
			}
		}
	});

	test("長さと、その長さの配列を同じ行に書く", () => {
		const spec = analyze("atcoder", japanese(["$N$\n$K$ $A_1$ $A_2$ $\\ldots$ $A_K$\n"], [
			"$1 \\leq N \\leq 10$", "$1 \\leq K \\leq N$", "$1 \\leq A_i \\leq 100$",
		], ["5\n2 10 20\n"]));
		for (const input of inputs(spec)) {
			const [k, ...values] = numbers(lines(input)[1]!);
			expect(values).toHaveLength(k!);
		}
	});

	test("クエリの種類を読む", () => {
		const spec = analyze("atcoder", japanese(["$N$ $Q$\n$\\rm{Query}$$_1$\n$\\vdots$\n$\\rm{Query}$$_Q$\n", "1 $p$ $x$\n", "2 $p$\n"], [
			"$1 \\le N \\le 10^6$", "$1 \\le Q \\le 3 \\times 10^5$", "全てのクエリは以下の制約を満たす", "$1 \\le p \\le N$", "$1 \\le x \\le 10^6$",
		], ["3 2\n1 2 5\n2 3\n"]));
		const seen = new Set<string>();
		for (const input of inputs(spec)) {
			const [head, ...queries] = lines(input);
			const [n, q] = numbers(head!);
			expect(queries).toHaveLength(q!);
			for (const query of queries) {
				const [type, p] = numbers(query);
				seen.add(String(type));
				expect(p!).toBeLessThanOrEqual(n!);
				expect(query.split(" ")).toHaveLength(type === 1 ? 3 : 2);
			}
		}
		expect([...seen].sort()).toEqual(["1", "2"]);
	});

	test("別の行にある値どうしの大小関係を守る", () => {
		const spec = analyze("atcoder", japanese(["$N$\n$K$\n"], ["$1 \\le K \\le N \\le 10$"], ["3\n2\n"]));
		for (const input of inputs(spec)) {
			const [n, k] = lines(input).map(Number);
			expect(k!).toBeLessThanOrEqual(n!);
		}
	});

	test("行番号との関係の条件を無視しない", () => {
		const spec = analyze("atcoder", japanese(["$N$\n$A_1$ $A_2$ $\\ldots$ $A_N$\n"], ["$2 \\le N \\le 10$", "$1 \\le A_i \\le N$", "$A_i \\neq i$"]));
		expect(spec.unreflected).not.toEqual([]);
	});

	test("長さが行ごとに書かれた行を繰り返す", () => {
		const spec = analyze("atcoder", japanese(["$N$\n$L_1$ $A_{1,1}$ $\\ldots$ $A_{1,L_1}$\n$L_2$ $A_{2,1}$ $\\ldots$ $A_{2,L_2}$\n$\\vdots$\n$L_N$ $A_{N,1}$ $\\ldots$ $A_{N,L_N}$\n"], [
			"$1 \\le N \\le 10$", "$1 \\le L_i$", "$L_i$ の総和は $100$ 以下", "$1 \\le A_{i,j} \\le 9$",
		], ["2\n1 3\n2 4 5\n"]));
		for (const input of inputs(spec)) {
			const [n, ...rows] = lines(input);
			expect(rows).toHaveLength(Number(n));
			for (const row of rows) expect(numbers(row)).toHaveLength(numbers(row)[0]! + 1);
		}
	});

	test("等号の無い不等式の列では、両端の値を含めない", () => {
		const spec = analyze("yukicoder", japanese(["$N$\n$c_1$ $c_2$ $\\ldots$ $c_N$\n"], [
			"$1 \\leq N \\leq 5$", "$0 \\leq c_1 < c_2 < \\dots < c_N < 6$",
		]));
		for (const input of inputs(spec)) {
			const values = numbers(lines(input)[1]!);
			expect(values.every((value, i) => value < 6 && (i === 0 || values[i - 1]! < value))).toBe(true);
		}
	});

	test("値の決まった要素を守り、N - 1 本の辺から木を作る", () => {
		const spec = analyze("libraryChecker", libraryCheckerPage([
			"## @{keyword.statement}", "$N$ 頂点の木が与えられる。", "## @{keyword.constraints}", "- $2 \\leq N \\leq 20$", "- $0 \\leq a_i \\leq 5$", "- $a_0 = 0$", "- $0 \\leq u_i, v_i < N$",
			"## @{keyword.input}", "~~~", "$N$", "$a_0$ $a_1$ $\\cdots$ $a_{N-1}$", "$u_0$ $v_0$", "$\\vdots$", "$u_{N-2}$ $v_{N-2}$", "~~~",
		].join("\n"), ""));
		expect(spec.rules.map(rule => rule.kind)).toContain("graph");
		for (const input of inputs(spec)) expect(lines(input)[1]!.startsWith("0")).toBe(true);
		expect(parseSpec(formatSpec(spec))).toEqual({url: undefined, ...spec});
	});

	test("yukicoder の制約の節と、テストケースの部分を読む", () => {
		const spec = analyze("yukicoder", yukicoderPage([
			"<h4>入力</h4><pre>\\(T\\)</pre><p>続いて \\(T\\) 個</p><pre>\\(N\\)\n</pre>",
			"<h4>制約</h4><ul><li>$1\\leq T\\leq 5$</li><li>$1≦N≦100$</li></ul>",
		].join("")));
		for (const input of inputs(spec)) {
			const [t, ...cases] = lines(input);
			expect(cases).toHaveLength(Number(t));
		}
	});

	test("<pre> を使わずに書かれた AOJ の入力形式を読む", () => {
		const spec = analyze("aoj", aojPage([
			"<h2>Input</h2><blockquote>$N$ $M$<br>$p_1$ $q_1$<br>:<br>$p_M$ $q_M$</blockquote>",
			"<h2>Constraints</h2><ul><li>1 ≤ N ≤ 10</li><li>1 ≤ M ≤ 10</li><li>1 ≤ p_i, q_i ≤ N</li></ul>",
		].join("")));
		for (const input of inputs(spec)) {
			const [head, ...rows] = lines(input);
			expect(rows).toHaveLength(numbers(head!)[1]!);
		}
	});

	test("ちょうど1回だけ現れるマスのあるグリッドを読む", () => {
		const spec = analyze("atcoder", japanese(["$H$ $W$\n$A_{1,1}A_{1,2}\\cdots A_{1,W}$\n$\\vdots$\n$A_{H,1}A_{H,2}\\cdots A_{H,W}$\n"], [
			"$2 \\le H,W \\le 500$", "$A_{i,j}$ は ., #, S, G のいずれか", "S と G は $A_{i,j}$ にそれぞれちょうど $1$ つずつ存在する",
		], ["2 3\nS.#\n..G\n"]));
		for (const input of inputs(spec)) {
			const cells = lines(input).slice(1).join("");
			expect(cells.match(/S/g)).toHaveLength(1);
			expect(cells.match(/G/g)).toHaveLength(1);
		}
	});

	test("添字の無い行を繰り返す", () => {
		const spec = analyze("libraryChecker", japanese(["$T$\n$A$ $B$\n$\\vdots$\n$A$ $B$\n"], [
			"$1 \\leq T \\leq 1000000$", "$0 \\leq A, B \\leq 1000000000000000000$",
		]));
		for (const input of inputs(spec, 5)) expect(lines(input)).toHaveLength(Number(lines(input)[0]) + 1);
	});

	test("総和に上限のある英語のテストケースを読む", () => {
		const spec = analyze("codeforces", {
			format: [], clauses: [], samples: [{input: "2\n3\n1 2 3\n1\n5\n"}], paragraphs: [
				"The first line contains a single integer $t$ ($1 \\le t \\le 100$) — the number of test cases.",
				"The first line of each test case contains a single integer $n$ ($1 \\le n \\le 10^5$).",
				"The second line of each test case contains $n$ integers $a_1, a_2, \\ldots, a_n$ ($1 \\le a_i \\le 10^9$).",
				"It is guaranteed that the sum of $n$ over all test cases does not exceed $2 \\cdot 10^5$.",
			]
		});
		inputs(spec);
	});

	test("読み取れない条件を残す", () => {
		const spec = analyze("atcoder", japanese(["$N$\n"], ["$1 \\leq N \\leq 10$", "答えが存在することが保証される"]));
		expect(spec.unreflected).toEqual(["unread: 答えが存在することが保証される"]);
	});

	test("形式に合わないサンプルを伝える", () => {
		const spec = analyze("atcoder", japanese(["$N$\n"], ["$1 \\leq N \\leq 10$"], ["11\n"]));
		expect(spec.unreflected[0]).toStartWith("sample 1 does not match");
	});
});

test("2つの文字列の長さをそろえ、長さの総和の上限を守る", () => {
	const spec = analyze("atcoder", japanese(["$T$\n$\\text{case}_1$\n$\\vdots$\n$\\text{case}_T$\n", "$A$\n$B$\n"], [
		"$1 \\le T \\le 10000$", "$A,B$ は 0, 1 からなる文字列", "$2 \\le |A|=|B| \\le 10^6$", "ひとつの入力について、 $|A|$ の総和は $10^6$ を超えない",
	], ["1\n010\n011\n"]));
	for (const input of inputs(spec)) {
		const [, ...strings] = lines(input);
		for (let i = 0; i < strings.length; i += 2) expect(strings[i]!).toHaveLength(strings[i + 1]!.length);
	}
});

test("同じ行の2つの値を、大小関係のとおりに並べる", () => {
	const spec = analyze("libraryChecker", japanese(["$N$ $Q$\n$l_0$ $r_0$\n$\\vdots$\n$l_{Q-1}$ $r_{Q-1}$\n"], [
		"$1 \\leq N, Q \\leq 500000$", "$0 \\leq l_i < r_i \\leq N$",
	]));
	for (const input of inputs(spec)) {
		for (const query of lines(input).slice(1)) {
			const [l, r] = numbers(query);
			expect(l!).toBeLessThan(r!);
		}
	}
});

test("Library Checker のクエリの種類を問題文から読む", () => {
	const statement = "## @{keyword.statement}\n\n- `$t_i$ = 0 $u$ $x$`: add.\n- `$t_i$ = 1 $u$`: print.\n";
	const problem = libraryCheckerPage(`${statement}\n## @{keyword.constraints}\n\n- $1 \\leq N, Q \\leq @{param.MAX}$\n- $0 \\leq u < N$\n- $0 \\leq x \\leq 9$\n\n## @{keyword.input}\n\n~~~\n$N$ $Q$\n$\\textrm{Query}_0$\n:\n$\\textrm{Query}_{Q - 1}$\n~~~\n`, "[params]\nMAX = 500000\n");
	const spec = analyze("libraryChecker", {...problem, samples: []});
	for (const input of inputs(spec)) {
		for (const query of lines(input).slice(1)) expect(query.split(" ")).toHaveLength(query.startsWith("0 ") ? 3 : 2);
	}
});

test("英語の文に並んだ使える文字を読む", () => {
	const spec = analyze("codeforces", {
		format: [], clauses: [], samples: [{input: "0110\n"}], paragraphs: [
			"The only line contains a single string $s$ ($1 \\le |s| \\le 500$) consisting of characters $\\texttt{0}$ and $\\texttt{1}$.",
		]
	});
	for (const input of inputs(spec)) expect(input).toMatch(/^[01]+\n$/);
});

test("同じシードからは同じ入力を作り、ファイルに書いて読み直しても変わらない", () => {
	const spec = analyze("atcoder", japanese(["$N$\n$A_1$ $\\ldots$ $A_N$\n"], ["$1 \\le N \\le 100$", "$-10^9 \\le A_i \\le 10^9$"]));
	const again = parseSpec(formatSpec(spec));
	expect(again.input).toEqual(spec.input);
	expect(generateInput(again, 7)).toBe(generateInput(spec, 7));
});

test("失敗する入力を、制約の範囲で小さくする", async () => {
	const spec = analyze("atcoder", japanese(["$N$\n$A_1$ $\\ldots$ $A_N$\n"], ["$1 \\le N \\le 100$", "$1 \\le A_i \\le 100$"]));
	// 値 5 以上があると失敗する解答
	const fails = async (input: string) => numbers(lines(input)[1]!).some(value => value >= 5);
	expect(await shrinkInput(spec, "4\n3 9 1 7\n", fails)).toBe("1\n5\n");
});

test("1行の前半と後半の値を別々に作る", () => {
	const spec = analyze("atcoder", japanese(["$X_1$ $Y_1$ $X_2$ $Y_2$\n"], ["$0 \\le X_1, Y_1, X_2, Y_2 \\le 1000$"]));
	expect(inputs(spec).some(input => {
		const [a, b, c, d] = numbers(lines(input)[0]!);
		return a !== c || b !== d;
	})).toBe(true);
});

test("2つの配列の値を、互いに相異なるようにする", () => {
	const spec = analyze("atcoder", japanese(["$N$\n$L_1$ $\\ldots$ $L_N$\n$R_1$ $\\ldots$ $R_N$\n"], [
		"$1 \\le N \\le 5$", "$1 \\le L_i, R_i \\le 10$", "$L_1, \\dots, L_N, R_1, \\dots, R_N$ はすべて相異なる",
	]));
	for (const input of inputs(spec)) {
		const values = lines(input).slice(1).join(" ").split(" ");
		expect(new Set(values).size).toBe(values.length);
	}
});

test("括弧で書かれた組を読む", () => {
	const spec = analyze("atcoder", japanese(["$N$ $M$\n$u_1$ $v_1$\n$\\vdots$\n$u_M$ $v_M$\n"], [
		"$1 \\le N \\le 5$", "$1 \\le M \\le 5$", "$1 \\le u_i, v_i \\le 5$", "$(u_1,v_1),(u_2,v_2),\\dots,(u_M,v_M)$ は相異なる",
	]));
	expect(spec.rules).toContainEqual({kind: "distinctPairs", left: "u", right: "v"});
	for (const input of inputs(spec)) {
		const rows = lines(input).slice(1);
		expect(new Set(rows).size).toBe(rows.length);
	}
});

test("省略の前後に同じ形で書かれた行を読む", () => {
	const spec = analyze("libraryChecker", japanese(["$T$\n$a_1$ $b_1$\n$\\vdots$\n$a_1$ $b_1$\n"], ["$1 \\le T \\le 10$", "$0 \\le a_1, b_1 \\le 9$"]));
	for (const input of inputs(spec)) expect(lines(input)).toHaveLength(Number(lines(input)[0]) + 1);
});

test("TeX の環境で書かれた行列を読む", () => {
	const spec = analyze("yukicoder", japanese(["$N$\n$\\begin{matrix} A_{1,1} & \\cdots & A_{1,N} \\\\ \\vdots & \\ddots & \\vdots \\\\ A_{N,1} & \\cdots & A_{N,N} \\end{matrix}$\n"], [
		"$1 \\le N \\le 5$", "$0 \\le A_{i,j} \\le 9$",
	]));
	for (const input of inputs(spec)) {
		const [n, ...rows] = lines(input);
		expect(rows).toHaveLength(Number(n));
		for (const row of rows) expect(numbers(row)).toHaveLength(Number(n));
	}
});

test("番号付きの見出しの下や、表の中に書かれた AOJ のサンプルを読む", () => {
	const headed = aojPage("<h3>Input</h3><pre>\n$N$\n</pre><h3>Examples</h3><h3>Input 1</h3><pre>\n4\n</pre><h3>Output 1</h3><pre>\n10\n</pre>");
	const table = aojPage("<h3>Input</h3><pre>\n$N$\n</pre><h3>Examples</h3><table class=\"ioexample\"><tr><th>Input</th><th>Output</th></tr><tr><td><pre>4\n</pre></td><td><pre>10\n</pre></td></tr></table>");
	for (const problem of [headed, table]) expect(problem.samples.map(sample => sample.input.trim())).toEqual(["4"]);
});

test("入力例と出力例の個数が違えば、出力例を使わない", () => {
	const headed = (name: string, body: string) => `<h3>${name}</h3><pre>\n${body}\n</pre>`;
	const block = (name: string, body: string) => `<div class="${name}"><div class="title">x</div><pre>${body}</pre></div>`;
	const pages = (outputs: string[]) => [
		aojPage(["1", "2"].map(n => headed(`Sample Input ${n}`, n)).join("") + outputs.map(n => headed(`Sample Output ${n}`, n)).join("")),
		yukicoderPage(headed("入力", "N") + headed("出力", "M") + ["1", "2"].map(n => headed("入力", n)).join("") + outputs.map(n => headed("出力", n)).join("")),
		codeforcesPage(["1", "2"].map(n => block("input", n)).join("") + outputs.map(n => block("output", n)).join("")),
	];
	const trimmed = (outputs: string[]) => pages(outputs).map(({samples}) => samples.map(({input, output}) => [input.trim(), output?.trim()]));
	for (const samples of trimmed(["2"])) expect(samples).toEqual([["1", undefined], ["2", undefined]]);
	for (const samples of trimmed(["1", "2"])) expect(samples).toEqual([["1", "1"], ["2", "2"]]);
});

test("サンプルで確かめていない入力形式を信用しない", () => {
	const spec = analyze("aoj", {...japanese(["$N$\n"], ["$1 \\le N \\le 10$"]), fetched: true});
	expect(spec.unreflected).toEqual(["there is no sample to check the format against"]);
});

test("配列が空のサンプルを確かめる", () => {
	const spec = analyze("atcoder", japanese(["$N$\n$A_1$ $\\ldots$ $A_N$\n$K$\n"], ["$0 \\le N \\le 3$", "$1 \\le A_i, K \\le 9$"], ["0\n\n5\n"]));
	inputs(spec);
});

test("問題の URL を見分ける", () => {
	expect(targetOf("https://codeforces.com/contest/4/problem/a")?.id).toBe("4A");
	expect(targetOf("https://codeforces.com/problemset/problem/4/A")?.id).toBe("4A");
	expect(targetOf("https://atcoder.jp/contests/abc400/tasks/abc400_c?lang=en")?.id).toBe("abc400_c");
	expect(targetOf("https://onlinejudge.u-aizu.ac.jp/courses/lesson/2/ITP1/1/ITP1_1_A")?.id).toBe("ITP1_1_A");
	expect(targetOf("https://example.com/problem/1")).toBeNull();
});
