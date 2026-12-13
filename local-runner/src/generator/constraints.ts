import {baseName, evaluate} from "./expression";
import {flatItems, type Spec, type Variable} from "./spec";

const NAME = /^\|?[A-Za-z](_(\{[^}]*\}|\w+))?\|?$/;

/** かっこの外のカンマで分ける。A_{i,j} の中では分けない。 */
function splitNames(text: string): string[] {
	const comma = topLevelComma(text);
	return comma < 0 ? [text.trim()] : [text.slice(0, comma).trim(), ...splitNames(text.slice(comma + 1))];
}

const isNames = (text: string) => splitNames(text).every((part) => NAME.test(part) || part === "...");

/** "(a_i, b_i) != (a_j, b_j)" は、行の組が重ならないことを表す。 */
function distinctPairs(math: string, spec: Spec): boolean {
	const found = math.replace(/_(\{[^}]*\}|\w+)/g, "").replace(/\s/g, "").match(/^\((\w+),(\w+)\)!=\(\1,\2\)(\(.*\))?$/);
	if (!found) return false;
	spec.rules.push({kind: "distinctPairs", left: found[1]!, right: found[2]!});
	return true;
}

export function variableOf(spec: Spec, name: string): Variable {
	return (spec.variables[name] ??= {});
}

/** かっこの外にある最初のカンマ。 */
function topLevelComma(text: string): number {
	let depth = 0;
	for (let i = 0; i < text.length; i++) {
		if ("({[".includes(text[i]!)) depth++;
		else if (")}]".includes(text[i]!)) depth--;
		else if (text[i] === "," && depth === 0) return i;
	}
	return -1;
}

/**
 * "1 <= A, B <= 5" のような不等式の連なりを読み、spec へ反映する。
 * names は入力に現れる変数の名前。式の全体を反映できなければ false。
 */
/** 添字の範囲の注記 "(0 <= i < K)" と、値の言い換え "(=131072)"、"= 2*10^5" を除く。 */
function withoutNotes(source: string): string {
	const math = source.replace(/\(\s*=\s*\d+\s*\)/g, "").replace(/(?<=<=?\s*)(\d[\d^* ]*)=\s*(\d[\d^* {}]*)(?=$|<)/g,
		(whole, a: string, b: string) => evaluate(a, {}) === evaluate(b, {}) ? b : whole).replace(/[.,]\s*$/, "");
	const stripped = math.replace(/[\s,]*\((?=[^()]*(?<![A-Za-z_{\\])[ijk](?![A-Za-z}]))[^()]*\)\s*$/, "");
	return /<|>|=|\\in/.test(stripped) ? stripped : math;
}

export function applyChain(source: string, spec: Spec, names: ReadonlySet<string>): boolean {
	const math = withoutNotes(source);
	if (distinctPairs(math, spec)) return true;
	// "P_i != P_j (i != j)" は相異なること
	const differ = math.match(/^([A-Za-z])_\{?i\}?\s*!=\s*\1_\{?j\}?\s*(\(\s*i\s*!=\s*j\s*\))?$/);
	if (differ && names.has(differ[1]!)) {
		spec.rules.push({kind: "distinct", name: differ[1]!});
		return true;
	}
	// "{u_i, v_i} != {u_j, v_j}" は、向きを問わず同じ組が無いこと
	const edge = math.replace(/_(\{[^}]*\}|\w+)/g, "").replace(/\s/g, "").match(/^\{(\w),(\w)\}!=\{\1,\2\}(\(.*\))?$/);
	if (edge && names.has(edge[1]!)) {
		spec.rules.push({kind: "distinctPairs", left: edge[1]!, right: edge[2]!, unordered: true});
		return true;
	}
	// "a_0 = 0"、"c_{N-1} != 0"
	const fixed = math.match(/^([A-Za-z])_(\d+|\{[^},]*\})\s*(=|!=)\s*(-?\d+)$/);
	if (fixed && names.has(fixed[1]!) && !/^\{?[ijk]\}?$/.test(fixed[2]!)) {
		spec.rules.push({kind: "element", name: fixed[1]!, index: fixed[2]!.replace(/[{}]/g, ""), op: fixed[3] as "=" | "!=", value: fixed[4]!});
		return true;
	}
	// "|x_i|, |y_i| <= 10^9" は、文字列でなければ絶対値の上限
	const absolute = math.match(/^(\|[A-Za-z]_[^|]*\|(?:\s*,\s*\|[A-Za-z]_[^|]*\|)*)\s*<=\s*([0-9^* ]+)$/);
	if (absolute) {
		const targets = [...absolute[1]!.matchAll(/\|([A-Za-z])_/g)].map((m) => m[1]!);
		if (targets.every((name) => names.has(name) && !spec.variables[name]?.charset)) {
			for (const name of targets) Object.assign(variableOf(spec, name), {min: `-(${absolute[2]!})`, max: absolute[2]!});
			return true;
		}
	}
	// "NM <= 5 * 10^5" は積
	const product = math.match(/^([A-Z])([A-Z])\s*<=\s*([0-9^* ]+)$/);
	if (product && names.has(product[1]!) && names.has(product[2]!)) {
		spec.rules.push({kind: "product", expr: `${product[1]}*${product[2]}`, max: product[3]!});
		return true;
	}
	// "A_i \in {1, 2, 3}"
	const member = math.match(/^(.+?)\\in\s*\{\s*(-?\d+(?:\s*,\s*-?\d+)*)\s*\}$/);
	if (member) {
		const targets = splitNames(member[1]!).map(baseName);
		if (!targets.every((name) => names.has(name))) return false;
		for (const name of targets) variableOf(spec, name).choices = member[2]!.split(",").map((part) => part.trim());
		return true;
	}
	// "|S| = N"
	const sized = math.match(/^\|([A-Za-z])(?:_\w+)?\|\s*=\s*([A-Za-z0-9^*]+)$/);
	if (sized && names.has(sized[1]!)) {
		variableOf(spec, sized[1]!).length = sized[2]!;
		return true;
	}
	// "|A| = |B|" は長さが等しいことを表す。残りの範囲は両方に当てる
	const equal = math.match(/\|([A-Za-z])\|\s*=\s*\|([A-Za-z])\|/);
	if (equal) {
		if (!applyChain(math.replace(equal[0], `|${equal[1]}|`), spec, names) || !applyChain(math.replace(equal[0], `|${equal[2]}|`), spec, names)) return false;
		spec.rules.push({kind: "sameLength", left: equal[1]!, right: equal[2]!});
		return true;
	}
	// 添字の下に書いた条件を、比較として分けない
	const parts = math.split(/(<=|>=|!=|<|>|=)(?![^{}]*\})/).map((part) => part.trim());
	if (parts.length < 3 || parts.includes("=")) return false;
	let operands = parts.filter((_, i) => i % 2 === 0);
	let operators = parts.filter((_, i) => i % 2 === 1);

	// "1 <= a <= 5, 1 <= b <= 5" のように1つの数式に複数の連なりがあるときは分ける
	for (let i = 1; i < operands.length - 1; i++) {
		const comma = topLevelComma(operands[i]!);
		if (comma < 0 || isNames(operands[i]!)) continue;
		const head = [...parts.slice(0, i * 2), operands[i]!.slice(0, comma)].join(" ");
		const tail = [operands[i]!.slice(comma + 1), ...parts.slice(i * 2 + 1)].join(" ");
		return applyChain(head, spec, names) && applyChain(tail, spec, names);
	}

	if (operators.every((operator) => operator === ">" || operator === ">=")) {
		operands = [...operands].reverse();
		operators = [...operators].reverse().map((operator) => operator.replace(">", "<"));
	}
	if (operators.length === 1 && operators[0] === "!=") {
		const [left, right] = operands as [string, string];
		if (!NAME.test(left) || !NAME.test(right)) return false;
		spec.rules.push({kind: "relation", left: baseName(left), op: "!=", right: baseName(right)});
		return true;
	}
	if (operators.some((operator) => operator !== "<" && operator !== "<=")) return false;

	// "\sum_{i} L_i <= 10^5"、"D_1 + D_2 + ... + D_N <= 10^6"、"1 <= \sum |S_i| <= 10^6"
	if (operators.length <= 2 && operands[operators.length - 1]!.includes(operators.length === 1 ? "" : "\\sum")) {
		const at = operators.length - 1;
		const total = operands[at]!.match(/^\\sum(?:_(?:\{[^}]*\}|\w))?(?:\^(?:\{[^}]*\}|\w))?\s*\{?\s*\|?([A-Za-z])(?:_(?:\{[^}]*\}|\w+))?\|?\s*\}?$/)
			?? operands[0]!.match(/^\|?([A-Za-z])_\{?1\}?\|?\s*\+.*\.\.\.\s*\+\s*\|?\1_/);
		if (total) {
			if (!names.has(total[1]!)) return false;
			spec.rules.push({kind: "sum", name: total[1]!, max: operators[at] === "<" ? `(${operands[at + 1]})-1` : operands[at + 1]!});
			return true;
		}
	}

	// "1 <= A_1 < ... < A_N <= T <= 10^9" は、並びの上限と、その先の範囲に分ける
	const gap = operands.indexOf("...");
	if (gap > 0) {
		const name = baseName(operands[gap - 1] ?? "");
		let last = gap + 1;
		while (baseName(operands[last + 1] ?? "") === name) last++;
		if (last + 2 < operands.length) {
			const join = (from: number, to: number) => operands.slice(from, to + 1).map((operand, i) => i === 0 ? operand : `${operators[from + i - 1]} ${operand}`).join(" ");
			return applyChain(join(0, last + 1), spec, names) && applyChain(`${operands[0]} ${operators.at(-1)} ${join(last + 1, operands.length - 1)}`, spec, names);
		}
	}

	// A_1 < A_2 < ... < A_N
	if (operands.includes("...")) {
		const inner = operands.slice(1, -1).filter((operand) => operand !== "...");
		const name = baseName(inner[0] ?? "");
		if (!name || inner.some((operand) => baseName(operand) !== name)) return false;
		const isElement = (operand: string) => operand === "..." || baseName(operand) === name;
		spec.rules.push({kind: "sorted", name, strict: operators[1] === "<"});
		const variable = variableOf(spec, name);
		const [first, last] = [operands[0]!, operands.at(-1)!];
		if (!isElement(first)) variable.min = operators[0] === "<" ? `(${first})+1` : first;
		if (!isElement(last)) variable.max = operators.at(-1) === "<" ? `(${last})-1` : last;
		return true;
	}

	// N * M <= 10^5
	if (operators.length === 1 && !isNames(operands[0]!) && operands[0]!.includes("*") && /[A-Za-z]/.test(operands[0]!)) {
		spec.rules.push({kind: "product", expr: operands[0]!, max: operators[0] === "<" ? `(${operands[1]})-1` : operands[1]!});
		return true;
	}

	const known = operands.map((operand) => isNames(operand) && splitNames(operand).every((name) => names.has(baseName(name.replace(/\|/g, "")))));
	const refersToElement = (bound: string) => [...bound.matchAll(/_\{?\s*([A-Za-z]+)/g)].some((m) => !/^[ijk]$/.test(m[1]!) && names.has(m[1]!));
	let used = false;
	for (let i = 0; i < operands.length; i++) {
		const operand = operands[i]!;
		const interior = i > 0 && i < operands.length - 1;
		if (interior && !isNames(operand)) {
			// 積や和でなければ、読み違えないようにあきらめる
			if (!/[*+]/.test(operand)) return false;
			spec.rules.push({kind: "product", expr: operand, min: operands[i - 1]!, max: operands[i + 1]!});
			used = true;
			continue;
		}
		// 両端は、反対側が定数のときだけ対象にする
		const edge = !interior && operands.length === 2 && known[i] && !known[1 - i];
		if (!((interior && known[i]) || edge)) {
			if (interior) return false;
			continue;
		}
		for (const raw of splitNames(operand)) {
			const isLength = /^\|.*\|$/.test(raw.trim());
			const name = baseName(raw.replace(/\|/g, ""));
			const variable = variableOf(spec, name);
			if (i > 0 && !known[i - 1] && refersToElement(operands[i - 1]!)) return false;
			if (i < operands.length - 1 && refersToElement(operands[i + 1]!)) return false;
			if (i > 0) {
				const left = operands[i - 1]!;
				const strict = operators[i - 1] === "<";
				if (i - 1 > 0 && known[i - 1]) {
					// u < v のような変数どうしの関係。範囲は連なりの左端から取る
					for (const other of splitNames(left)) spec.rules.push({kind: "relation", left: baseName(other), op: strict ? "<" : "<=", right: name});
					if (isLength) variable.minLength = operands[0];
					else variable.min = operands[0];
				} else {
					const lower = strict ? `(${left})+1` : left;
					if (isLength) variable.minLength = lower;
					else variable.min = lower;
				}
			}
			if (i < operands.length - 1) {
				const right = operands[i + 1]!;
				const strict = operators[i] === "<";
				const upper = i + 1 < operands.length - 1 && known[i + 1] ? operands.at(-1)! : strict ? `(${right})-1` : right;
				if (isLength) variable.length = upper;
				else variable.max = upper;
			}
			used = true;
		}
	}
	return used;
}

/** 積の上限にしか現れない変数の範囲を、1 から上限までにする。 */
export function fillProductRanges(spec: Spec, names: ReadonlySet<string>): void {
	for (const rule of spec.rules) {
		if (rule.kind !== "product") continue;
		for (const name of rule.expr.match(/[A-Za-z](_(\{[^}]*\}|\w+))?/g)?.map(baseName) ?? []) {
			if (!names.has(name)) continue;
			const variable = variableOf(spec, name);
			variable.min ??= "1";
			variable.max ??= rule.max;
		}
	}
}

/** "1 <= L_i" と総和の上限だけがある値は、総和の上限まで。 */
export function fillSumRanges(spec: Spec): void {
	for (const rule of spec.rules) {
		if (rule.kind !== "sum") continue;
		const variable = spec.variables[rule.name];
		if (variable && variable.min !== undefined && !variable.charset) variable.max ??= rule.max;
		if (variable?.charset && variable.minLength !== undefined) variable.length ??= rule.max;
	}
}

/** 個数に使う変数は、下限が書かれていなければ 1 にする("n <= 100" だけの問題)。 */
export function fillCountMinimums(spec: Spec): void {
	for (const item of flatItems(spec.input)) {
		const counts = "array" in item ? [item.length] : "rows" in item ? [item.count] : "grid" in item ? [item.height, item.width]
			: "triangle" in item ? [item.size] : "cases" in item ? [item.cases] : "queries" in item ? [item.queries] : [];
		for (const name of counts) {
			const variable = spec.variables[name];
			if (variable?.max !== undefined) variable.min ??= "1";
		}
	}
}

/** グリッドと三角形の文字は、1マスが1文字。 */
export function fillCellLengths(spec: Spec): void {
	for (const item of flatItems(spec.input)) {
		const variable = "grid" in item ? spec.variables[item.grid] : "triangle" in item ? spec.variables[item.triangle] : undefined;
		if (variable?.charset) variable.length = "1";
	}
}

/** 範囲の分からない変数。 */
export function missingRanges(spec: Spec, names: Iterable<string>): string[] {
	return [...names].filter((name) => {
		if (spec.rules.some((rule) => rule.kind === "permutation" && rule.name === name)) return false;
		const variable = spec.variables[name];
		if (!variable) return true;
		if (variable.charset) return variable.length === undefined && !spec.rules.some((rule) => rule.kind === "sameLength" && rule.right === name);
		return !variable.choices && (variable.min === undefined || variable.max === undefined);
	});
}
