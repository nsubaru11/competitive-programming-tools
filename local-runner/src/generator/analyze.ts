/** 取り出した問題文から、形式と制約を作る。読めなかったことは unreflected に残す。 */

import {applyChain, fillCellLengths, fillCountMinimums, fillSumRanges, fillProductRanges, missingRanges} from "./constraints";
import {readEnglish} from "./english";
import {evaluate} from "./expression";
import {inferFormat, parseFormat} from "./format";
import {generateInput} from "./generate";
import {parseInput} from "./input";
import {readJapanese} from "./japanese";
import {normalizeClause, type ProblemText} from "./pages";
import {emptySpec, flatItems, inputNames, scalarsOf, type Spec} from "./spec";
import type {Site} from "./target";

/** 生成できることを確かめる回数。 */
const TRIAL_SEEDS = 20;

/** 説明文にあると、入力の条件かもしれない語。 */
const CONDITION_WORDS = /異な|保証|順列|連結|木であ|昇順|単純|英小文字|英大文字|のとき|の場合|重複|複数のデータセット|distinct|different|unique|no two|guaranteed|permutation|sorted|connected|simple graph|tree|datasets/i;

/**
 * 辺の数が頂点の数より1つ少ない辺の一覧は、木として作る。
 * 木ではない入力も許される問題でも、木はその条件を破らない。
 */
function assumeTree(spec: Spec, statement: string): void {
	if (spec.rules.some((rule) => rule.kind === "graph") || !/木|tree/i.test(statement)) return;
	const env = Object.fromEntries(flatItems(spec.input).flatMap(scalarsOf).map((name) => [name, 10]));
	for (const item of flatItems(spec.input)) {
		if (!("rows" in item) || item.rows.length < 2) continue;
		const [u, v] = item.rows as [string, string];
		const [from, to] = [spec.variables[u], spec.variables[v]];
		if (!from?.min || !from.max || from.min !== to?.min || from.max !== to.max) continue;
		const vertices = evaluate(from.max, env) - evaluate(from.min, env) + 1;
		if (evaluate(item.count, env) !== vertices - 1) continue;
		spec.rules.push({kind: "graph", u, v, tree: true, simple: true, connected: true});
		return;
	}
}

/**
 * Library Checker は条件を制約の欄に並べるので、説明文では、欄に書かれないことがある条件だけを調べる。
 * 問いの文("異なる部分文字列の個数")に当たらないように絞る。
 */
const STATEMENT_WORDS = /交代行列|歪対称|skew-?symmetric|単純(な)?(無向|有向|連結)?グラフ|simple (un)?(directed )?graph|連結(な|である)|is connected/i;

/**
 * 大小関係は、同じ行の値なら作るときに合わせる。別の行の値との関係は、後に作る方の範囲にする。
 * 範囲にできないもの(行番号との関係、並びどうしの関係)は、読めなかったことにする。
 */
function placeRelations(spec: Spec): void {
	const items = flatItems(spec.input);
	const rowsOfValues = items.map((item) => "rows" in item ? item.rows : scalarsOf(item));
	const order = inputNames(spec.input);
	const scalars = new Set(items.flatMap(scalarsOf));
	spec.rules = spec.rules.filter((rule) => {
		if (rule.kind !== "relation" || rowsOfValues.some((names) => names.includes(rule.left) && names.includes(rule.right))) return true;
		const [left, right] = [order.indexOf(rule.left), order.indexOf(rule.right)];
		const [earlier, later] = left < right ? [rule.left, rule.right] : [rule.right, rule.left];
		if (rule.op === "!=" || left < 0 || right < 0 || !scalars.has(earlier)) {
			spec.unreflected.push(`unread: ${rule.left} ${rule.op} ${rule.right}`);
			return false;
		}
		const variable = spec.variables[later] ??= {};
		const upper = later === rule.left;
		const key = upper ? "max" : "min";
		// 文字列との関係("K < |S|")は、長さと比べる
		const value = spec.variables[earlier]?.charset ? `|${earlier}|` : earlier;
		const bound = rule.op === "<" ? `(${value})${upper ? "-" : "+"}1` : value;
		const current = variable[key];
		if (current !== bound) variable[key] = current === undefined ? bound : `${upper ? "min" : "max"}(${current}, ${bound})`;
		return false;
	});
}

/** 定数の範囲が重なれば狭いほうにする。ほかの値が変わるときは false。 */
function merge(before: Spec["variables"], after: Spec["variables"]): boolean {
	return Object.entries(before).every(([name, variable]) => Object.entries(variable).every(([key, value]) => {
		const current = after[name]![key as keyof typeof variable];
		if (JSON.stringify(current) === JSON.stringify(value)) return true;
		if (key !== "min" && key !== "max") return false;
		const [a, b] = [evaluate(value as string, {}), evaluate(current as string, {})];
		if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
		after[name]![key] = (key === "min" ? a > b : a < b) ? value as string : current as string;
		return true;
	}));
}

/** 1つの文を読み、読めなければ途中まで反映した内容を戻す。 */
function readClause(clause: string, spec: Spec, names: ReadonlySet<string>, inline: boolean): boolean {
	const before = JSON.stringify([spec.variables, spec.rules]);
	const read = inline
		// 数式だけを読む。添字の範囲(1 <= i <= N)は除き、"N (1 <= N <= 5)" はかっこの中を読む
		? applyChain(normalizeClause(clause).replace(/\(\s*1\s*<=\s*[ij](\s*,\s*[ij])?\s*<=?\s*[\w-]+\s*\)|,\s*1\s*<=\s*[ij](\s*,\s*[ij])?\s*<=?\s*[\w-]+/g, "")
			.replace(/^[^<>=(]*\(([^()]*<[^()]*)\)\s*$/, "$1")
			// "Ai" は添字の書き忘れ
			.replace(/\b([A-Za-z])([ij])\b/g, "$1_$2"), spec, names)
		: readJapanese(clause, spec, names);
	// 先に読んだ範囲と違う値にする文は、どちらが正しいか分からないので採らない
	if (read && merge(JSON.parse(before)[0] as Spec["variables"], spec.variables)) return true;
	const [variables, rules] = JSON.parse(before) as [Spec["variables"], Spec["rules"]];
	Object.assign(spec, {variables, rules});
	return false;
}

export function analyze(site: Site, problem: ProblemText): Spec {
	let spec = emptySpec();
	let names = new Set<string>();
	if (site === "codeforces") {
		({spec, names} = readEnglish(problem.paragraphs ?? []));
	} else {
		const format = parseFormat(problem.format);
		if (format) {
			spec.input = format.input;
			names = format.names;
		}
		for (const clause of problem.clauses) {
			if (!readClause(clause, spec, names, problem.inline ?? false)) spec.unreflected.push(`unread: ${clause}`);
		}
		let prose = problem.prose ?? "";
		assumeTree(spec, [prose, ...problem.clauses].join("\n"));
		// 木として作るので、木と連結の説明は反映できている
		if (spec.rules.some((rule) => rule.kind === "graph" && rule.tree)) prose = prose.replace(/木であ|連結|connected|tree/gi, "");
		if (spec.rules.some((rule) => rule.kind === "distinctPairs" || rule.kind === "graph" && rule.simple)) prose = prose.replace(/単純|simple/gi, "");
		if (problem.inline) {
			// "c_i は 'A', 'B' のいずれか" のように、数式の外に条件を書くことがある
			for (const sentence of prose.split(/\n|。/).map((line) => line.trim())) {
				if (/\$.*\$\s*(は|の(総和|和|合計))/.test(sentence) && readClause(sentence, spec, names, false)) prose = prose.replace(sentence, "");
			}
		}
		if ((site === "libraryChecker" ? STATEMENT_WORDS : CONDITION_WORDS).test(prose)) spec.unreflected.push("check the statement: it may describe conditions that are not in the constraints");
	}
	if (spec.input.length === 0) {
		const inferred = inferFormat(problem.samples.map((sample) => sample.input));
		if (inferred) {
			spec.input = inferred;
			names = new Set(inputNames(inferred));
			spec.unreflected.push("the input format was inferred from the samples: check the names and lengths");
		} else spec.unreflected.push("the input format could not be read");
	}

	fillProductRanges(spec, names);
	fillCellLengths(spec);
	fillCountMinimums(spec);
	fillSumRanges(spec);
	placeRelations(spec);
	spec.rules = [...new Map(spec.rules.map((rule) => [JSON.stringify(rule), rule])).values()];
	const missing = missingRanges(spec, names);
	for (const name of missing) spec.unreflected.push(`no range for ${name}`);
	if (spec.input.length > 0 && missing.length === 0) check(spec, problem);
	return spec;
}

/** 形式では空白で区切ってあっても、入力は詰めて書くグリッドがある。入力例が合うほうにする。 */
function fixGridSpacing(spec: Spec, samples: ProblemText["samples"]): void {
	for (const item of flatItems(spec.input)) {
		if (!("grid" in item) || !item.spaced || !spec.variables[item.grid]?.charset) continue;
		if (samples.every((sample) => !("error" in parseInput(spec, sample.input)))) return;
		item.spaced = false;
		if (samples.some((sample) => "error" in parseInput(spec, sample.input))) item.spaced = true;
	}
}

/** 公式の入力例が合うことと、入力を作れることを確かめる。 */
function check(spec: Spec, problem: ProblemText): void {
	fixGridSpacing(spec, problem.samples);
	for (const [i, sample] of problem.samples.entries()) {
		const result = parseInput(spec, sample.input);
		if ("error" in result) {
			spec.unreflected.push(`sample ${i + 1} does not match: ${result.error}`);
			return;
		}
	}
	try {
		for (let seed = 1; seed <= TRIAL_SEEDS; seed++) generateInput(spec, seed);
	} catch (error) {
		spec.unreflected.push(error instanceof Error ? error.message : String(error));
	}
}
