/** 取り出した問題文から、形式と制約を作る。読めなかったことは unreflected に残す。 */

import {errorMessage} from "@cp-tools/shared";
import {assumeTree, fillCellLengths, fillCountMinimums, fillProductRanges, fillSumRanges, missingRanges, placeRelations, reflectBipartite} from "./complete";
import {applyChain} from "./constraints";
import {readEnglish} from "./english";
import {evaluate} from "./expression";
import {inferFormat, parseFormat} from "./format";
import {generateInput} from "./generate";
import {parseInput} from "./input";
import {readJapanese} from "./japanese";
import {normalizeClause, type ProblemText} from "./pages";
import {unsupportedRules} from "./ruleSupport";
import {emptySpec, flatItems, inputNames, type Spec} from "./spec";
import type {Site} from "./target";

/** 生成できることを確かめる回数。 */
const TRIAL_SEEDS = 20;

/** 説明文にあると、入力の条件かもしれない語。 */
const CONDITION_WORDS = /異な|相異|相違|ならば|≠|\\neq|行き来|到達|保証|順列|連結|木であ|昇順|単純|英小文字|英大文字|のとき|の場合|重複|複数のデータセット|distinct|different|unique|no two|guaranteed|permutation|sorted|connected|simple graph|tree|datasets/i;

/**
 * Library Checker は条件を制約の欄に並べるので、説明文では、欄に書かれないことがある条件だけを調べる。
 * 問いの文（"異なる部分文字列の個数"）に当たらないように絞る。
 */
const STATEMENT_WORDS = /保証|guaranteed|交代行列|歪対称|skew-?symmetric|単純(な)?(無向|有向|連結)?グラフ|simple (un)?(directed )?graph|連結(な(?!ら)|である)|is connected/i;

/** 「空でない部分集合の個数」など、数え上げる対象の説明は除く。 */
const NONEMPTY_INPUT = /[がは]\s*空では?ない|空では?ない[^。．\n]*与え|not empty|(?:is|are|must be|given (?:a|an)) non-?empty/i;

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
		// 数式だけを読む。添字の範囲（1 <= i <= N）は除き、"N (1 <= N <= 5)" はかっこの中を読む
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

/**
 * 問題文から、入力の形式、値の範囲、条件を読み取る。
 * 読み取れなかった条件と、サンプルに合わなかったことは unreflected に残し、利用者が gen.json を直せるようにする。
 */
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
		for (const name of problem.permutations ?? []) {
			if (!spec.rules.some(rule => rule.kind === "permutation" && rule.name === name)) {
				spec.unreflected.push(`check the permutation of ${name} in the statement`);
			}
		}
		let prose = problem.prose ?? "";
		const statement = [prose, ...problem.clauses].join("\n");
		assumeTree(spec, statement);
		reflectBipartite(spec, statement);
		// 木として作るので、木と連結の説明は反映できている
		if (spec.rules.some(rule => rule.kind === "graph" && rule.tree)) prose = prose.replace(/木であ|連結|connected|tree/gi, "");
		if (spec.rules.some(rule => rule.kind === "distinctPairs" || rule.kind === "graph" && rule.simple)) prose = prose.replace(/単純|simple/gi, "");
		if (problem.inline) {
			// "c_i は 'A', 'B' のいずれか" のように、数式の外に条件を書くことがある
			for (const sentence of prose.split(/\n|。/).map(line => line.trim())) {
				if (/\$.*\$\s*(は|の(総和|和|合計)|ならば)|互いに行き来/.test(sentence) && readClause(sentence, spec, names, false)) prose = prose.replace(sentence, "");
			}
		}
		const unchecked = site === "libraryChecker" ? STATEMENT_WORDS.test(prose) || NONEMPTY_INPUT.test(prose) : CONDITION_WORDS.test(prose);
		if (unchecked) spec.unreflected.push("check the statement: it may describe conditions that are not in the constraints");
	}
	if (spec.input.length === 0) {
		const inferred = inferFormat(problem.samples.map(sample => sample.input));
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
	spec.rules = [...new Map(spec.rules.map(rule => [JSON.stringify(rule), rule])).values()];
	const unsupported = unsupportedRules(spec);
	spec.unreflected.push(...unsupported);
	const missing = missingRanges(spec, names);
	for (const name of missing) spec.unreflected.push(`no range for ${name}`);
	if (spec.input.length > 0 && missing.length === 0 && unsupported.length === 0) check(spec, problem);
	return spec;
}

/** 形式では空白で区切ってあっても、入力は詰めて書くグリッドがある。入力例が合うほうにする。 */
function fixGridSpacing(spec: Spec, samples: ProblemText["samples"]): void {
	for (const item of flatItems(spec.input)) {
		if (!("grid" in item) || !item.spaced) continue;
		if (samples.every(sample => !("error" in parseInput(spec, sample.input)))) return;
		item.spaced = false;
		if (samples.some(sample => "error" in parseInput(spec, sample.input))) item.spaced = true;
	}
}

/** 公式の入力例が合うことと、入力を作れることを確かめる。 */
function check(spec: Spec, problem: ProblemText): void {
	if (problem.fetched && problem.samples.length === 0) spec.unreflected.push("there is no sample to check the format against");
	fixGridSpacing(spec, problem.samples);
	for (const [i, sample] of problem.samples.entries()) {
		const result = parseInput(spec, sample.input);
		if ("error" in result) {
			spec.unreflected.push(`sample ${i + 1} does not match: ${result.error}`);
			return;
		}
	}
	if (spec.unreflected.length > 0) return;
	try {
		for (let seed = 1; seed <= TRIAL_SEEDS; seed++) generateInput(spec, seed);
	} catch (error) {
		spec.unreflected.push(errorMessage(error));
	}
}
