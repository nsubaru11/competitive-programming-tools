import {applyChain, variableOf} from "./constraints";
import {baseName, normalizeTex} from "./expression";
import {flatItems, type GraphRule, scalarsOf, type Spec} from "./spec";

const CHARSETS: ReadonlyArray<readonly [RegExp, string]> = [
	[/英小文字/, "abcdefghijklmnopqrstuvwxyz"],
	[/英大文字/, "ABCDEFGHIJKLMNOPQRSTUVWXYZ"],
	[/数字|0[～〜~]9/, "0123456789"],
];

/** 数式を置き換えた印。 */
const M = /* language=JSRegexp */ "⟨(\\d+)⟩";

const literal = (text: string) => text.replace(/\\mathrm|\\texttt|[{}`"'「」 ]/g, "");

/** 添字を含む範囲の式。 */
const INDEX_RANGE = /(^|[^A-Za-z_{])[ij]([^A-Za-z]|$)|^\s*\(?\s*1\s*<=\s*k\s*<=?\s*[A-Za-z]\s*\)?\s*$/;
/**
 * かっこで囲んだ式だけの注記。
 * 上限の前の `=` は `[^<]*` で読む。`=?` でも読めるようにすると、一致しない式で、範囲が1つ増えるごとに時間が2倍になる。
 */
const INDEX_NOTE = /^\s*\(\s*1\s*<=?\s*[ijk]\s*<[^<]*(,\s*1\s*<=?\s*[ijk]\s*<[^<]*)*\)\s*$/;

/** "(u_1,v_1), ..., (u_M,v_M)" や "(L_i,R_i)" のような、同じ組の並び。 */
function pairOf(math: string): [string, string] | null {
	const plain = math.replace(/_(\{[^}]*\}|\w+)/g, "").replace(/\.\.\.|\s/g, "");
	const pairs = [...plain.matchAll(/\(([A-Za-z]),([A-Za-z])\)/g)];
	if (pairs.length === 0 || plain.replace(/\([A-Za-z],[A-Za-z]\)|,/g, "") !== "") return null;
	const [, left, right] = pairs[0]!;
	return pairs.every(pair => pair[1] === left && pair[2] === right) ? [left!, right!] : null;
}

/** 「相異なる」と書かれた数式が、組、1つの並び、複数の並びや値のどれを指すかを見分ける。 */
function distinct(math: string, spec: Spec, names: ReadonlySet<string>): boolean {
	const pair = pairOf(math);
	if (pair) {
		spec.rules.push({kind: "distinctPairs", left: pair[0], right: pair[1]});
		return true;
	}
	const targets = [...new Set(baseName(math).split(",").map(name => name.trim()).filter(name => name && name !== "..."))];
	if (targets.length < 2) {
		for (const name of targets) spec.rules.push({kind: "distinct", name});
		return targets.length === 1;
	}
	if (!targets.every(name => names.has(name))) return false;
	// "L_1, ..., L_N, R_1, ..., R_N" は、全部の値が相異なる
	if (math.includes("...")) {
		spec.rules.push({kind: "distinct", name: targets[0]!, others: targets.slice(1)});
		return true;
	}
	// "A, B, C" や "A_i, B_i" は、2つずつ異なる。並びの名前だけなら、どちらとも取れるので読まない
	const scalars = new Set(flatItems(spec.input).flatMap(scalarsOf));
	if (!/_\{?i\}?/.test(math) && !targets.every(name => scalars.has(name))) return false;
	for (const [i, left] of targets.entries()) {
		for (const right of targets.slice(i + 1)) spec.rules.push({kind: "relation", left, op: "!=", right});
	}
	return true;
}

/**
 * 日本語の制約を1文読む。文の全体がひな形に一致したときだけ spec に反映する。
 * 一部だけを読んで残りを落とすことはしない。
 */
export function readJapanese(clause: string, spec: Spec, names: ReadonlySet<string>): boolean {
	const maths: string[] = [];
	const skeleton = clause
		.replace(/^\s*[・･]\s*/, "")
		// "$1 \le N \le$ $2 \times 10^5$" のように、式の途中で区切ったもの
		.replace(/(\\leq|\\le|\\lt|<=|<|≤)\s*\$\s*\$/g, "$1 ")
		.replace(/\$([^$]*)\$/g, (_, math: string) => `⟨${maths.push(normalizeTex(math)) - 1}⟩`)
		.replace(/[（(]実数[^）)]*[）)]/g, "")
		// 添字の範囲の注記：(1 ≤ i ≤ N)、(1 ≤ i ≤ N, 1 ≤ j ≤ M)。かっこが数式の中にあることもある
		.replace(/(?:[（(]\s*⟨\d+⟩(?:\s*[,、]\s*⟨\d+⟩)*\s*[）)]|⟨\d+⟩)\s*(?=[。.]?\s*$)/, whole => {
			const inner = [...whole.matchAll(/⟨(\d+)⟩/g)].map(m => maths[Number(m[1])]!);
			const isNote = whole.startsWith("⟨") ? inner.every(math => INDEX_NOTE.test(math)) : inner.every(math => INDEX_RANGE.test(math));
			return isNote ? "" : whole;
		})
		.replace(/^\s*(各|すべての|全ての)(テストケース|クエリ)(について|において|で)は?、?/, "")
		.replace(/[（(]ここで[^）)]*[）)]/g, "")
		.replace(/^\s*⟨\d+⟩\s*を\s*⟨\d+⟩\s*の長さとして、?/, "")
		.replace(/の\s*⟨\d+⟩\s*種類の文字/, "")
		// "(i ≠ j)" の注記
		.replace(/[（(]?\s*⟨(\d+)⟩\s*[）)]?\s*(?=[。.]?\s*$)/, (whole, i: string) => /^\s*\(?\s*[ijk](_\w+)?\s*!=\s*[ijk](_\w+)?\s*\)?\s*$/.test(maths[Number(i)]!) ? "" : whole)
		// "# か ." の "." は文末ではない
		.replace(/[。．]\s*$/, "")
		.replace(/(?<!(か|または|と|、|,)\s*)\.\s*$/, "")
		.replace(/\s+/g, "");
	const match = (pattern: string) => skeleton.match(new RegExp(`^${pattern.replace(/M/g, M)}(?:である|です)?$`));
	const math = (index: string | undefined) => maths[Number(index)]!;
	const list = (index: string | undefined) => baseName(math(index)).split(",").map(name => name.replace(/^\(|\)$/g, "").trim()).filter(name => name && name !== "...");
	const chain = (index: string | undefined) => applyChain(math(index).replace(/\s*\(\s*1\s*<=\s*[ij][^)]*\)\s*$/, ""), spec, names);
	const setCharset = (targets: string[], charset: string) => {
		for (const name of targets) variableOf(spec, name).charset = charset;
		return true;
	};
	/** どれか1文字を表す書き方。 */
	const setCharacter = (targets: string[], charset: string) => {
		for (const name of targets) variableOf(spec, name).length ??= "1";
		return setCharset(targets, charset);
	};
	const graph = (flags: Partial<GraphRule>): boolean => {
		const rows = flatItems(spec.input).find(item => "rows" in item && item.rows.length >= 2) as {rows: string[]} | undefined;
		if (!rows) return false;
		let rule = spec.rules.find((candidate): candidate is GraphRule => candidate.kind === "graph");
		if (!rule) spec.rules.push(rule = {kind: "graph", u: rows.rows[0]!, v: rows.rows[1]!});
		Object.assign(rule, flags);
		return true;
	};
	let found: RegExpMatchArray | null;

	// 型の説明。整数は範囲の制約と合わせて扱うので、読むだけにする
	if (match("(?:入力(?:される(?:値|数値))?は|与えられる(?:値|数値|数)は)?(?:すべて|全て)(?:の値は)?整数")) return true;
	if (match("(?:入力される(?:値|数値)|与えられる(?:値|数値|数))は(?:正の)?整数")) return true;
	if (match("(?:入力(?:の?値)?は|値は)(?:すべて|全て)整数(?:値)?")) return true;
	if (match("M(?:、M)*(?:は|はすべて|は全て)(?:正の?|非負)?整数")) return true;
	if (match("(?:タイプ|種類)Mのクエリは(?:以下|次)の制約を(?:満たす|みたす)")) return true;

	// "タイプ 1,2 のクエリにおいて、1 <= x <= 60"。ほかの種類と範囲が食い違えば読まない
	const typed = clause.match(/^\s*(?:(?:タイプ|種類)\s*\$[^$]*\$\s*の|\$[^$]*\$\s*種類目の)(?:クエリ)?(?:において|では|について)は?、?(.*)$/);
	if (typed) {
		const before = structuredClone(spec.variables);
		if (!readJapanese(typed[1]!, spec, names)) return false;
		return Object.entries(before).every(([name, variable]) => ["min", "max"].every(key => {
			const old = variable[key as "min" | "max"];
			return old === undefined || old === spec.variables[name]?.[key as "min" | "max"];
		}));
	}
	// "`0 $p$ $x$` 形式のクエリについて"
	if (match("`[^`]*`(?:形式)?の?クエリ(?:について|に対して|において|では)?[:：]?")) return true;
	// 後に続く制約の前置き
	if (match("(?:全ての|すべての|各)?(?:クエリ|テストケース)は(?:以下|次)の(?:制約|条件)を満たす")) return true;

	if ((found = match("M"))) return chain(found[1]);
	if ((found = match("M[（(]M[）)]"))) return chain(found[1]);
	if ((found = match("Mは?Mを満たす整数"))) return chain(found[2]);
	if ((found = match("Mは?Mを満たす素数"))) {
		if (!chain(found[2])) return false;
		for (const name of list(found[1])) variableOf(spec, name).prime = true;
		return true;
	}
	if ((found = match("Mは、?M以上M以下の整数"))) return applyChain(`${math(found[2])} <= ${math(found[1])} <= ${math(found[3])}`, spec, names);

	// "P = 1 または P = -1"
	if ((found = match("M(?:または|か)M"))) {
		const sides = [found[1], found[2]].map(index => math(index).match(/^\s*([A-Za-z])\s*=\s*(-?\d+)\s*$/));
		if (sides[0] && sides[1] && sides[0][1] === sides[1][1] && names.has(sides[0][1]!)) {
			variableOf(spec, sides[0][1]!).choices = [sides[0][2]!, sides[1][2]!];
			return true;
		}
	}
	// "S は AA, AB, BB のいずれか"
	if ((found = match("Mは、?((?:[A-Za-z0-9]+(?:、|,|か|または))+[A-Za-z0-9]+)のいずれか(?:の文字列)?"))) {
		const choices = found[2]!.split(/、|,|か|または/);
		for (const name of list(found[1])) variableOf(spec, name).choices = choices;
		return true;
	}
	if ((found = match("Mは?M以下の(非負|正の|正)整数"))) {
		return applyChain(`${found[3] === "非負" ? 0 : 1} <= ${math(found[1])} <= ${math(found[2])}`, spec, names);
	}
	if ((found = match("Mは、?M(?:または|か)M(?:のいずれか|のどちらか)?"))) {
		const choices = [math(found[2]), math(found[3])].map(literal);
		if (choices.every(choice => /^-?\d+$/.test(choice))) {
			for (const name of list(found[1])) variableOf(spec, name).choices = choices;
			return true;
		}
		return choices.every(choice => choice.length === 1) && setCharacter(list(found[1]), choices.join(""));
	}
	if ((found = match("Mは、?(.+?)(?:の?(?:いずれか|どれか|どちらか))(?:の(?:数字|文字|整数))?"))) {
		const choices = found[2]!.split(/、|,|または|か(?=⟨)/).map(part => literal(part.replace(/⟨(\d+)⟩/g, (_, i: string) => math(i)))).flatMap(part => part.split(","));
		if (choices.every(choice => /^-?\d+$/.test(choice))) {
			for (const name of list(found[1])) variableOf(spec, name).choices = choices;
			return true;
		}
		return choices.every(choice => choice.length === 1) && setCharacter(list(found[1]), choices.join(""));
	}
	// "# か ." のように記号を2つ並べる形
	if ((found = match("Mは、?([^⟨⟩A-Za-z0-9])(?:か|または)([^⟨⟩A-Za-z0-9])"))) return setCharacter(list(found[1]), found[2]! + found[3]!);
	// "S と G は A にそれぞれちょうど1つずつ存在する"
	if ((found = match("((?:[A-Za-z]|M)(?:と(?:[A-Za-z]|M))*)(?:は|が)、?M(?:の中)?に(?:は)?(?:それぞれ)?ちょうど(?:M|1)(?:つ|個)(?:ずつ)?(?:存在する|含まれる)"))) {
		// found[2] と found[3] は、values の中の数式
		const count = found[5] === undefined ? "1" : math(found[5]);
		const values = found[1]!.split("と").map(part => literal(part.replace(/⟨(\d+)⟩/g, (_, i: string) => math(i))));
		if (count !== "1" || values.some(value => value.length !== 1)) return false;
		for (const value of values) spec.rules.push({kind: "once", name: list(found[4])[0]!, value});
		return true;
	}

	if ((found = match("Mは、?(?:長さMの)?(.+?)(?:のみ)?から(?:なる|構成される)(長さ(?:M)?(?:以上M以下)?の)?(?:文字列)?"))) {
		const kinds = found[3]!;
		const spelled = kinds.replace(/⟨(\d+)⟩/g, (_, i: string) => math(i));
		let charset = CHARSETS.filter(([pattern]) => pattern.test(spelled)).map(([, characters]) => characters).join("");
		if (!charset) {
			const characters = kinds.split(/と|、|および|または|,|及び/).map(part => literal(part.replace(/⟨(\d+)⟩/g, (_, i: string) => math(i))));
			if (characters.some(character => character.length !== 1)) return false;
			charset = characters.join("");
		}
		const targets = list(found[1]);
		setCharset(targets, charset);
		const tail = [...(found[4] ?? "").matchAll(/⟨(\d+)⟩/g)].map(m => math(m[1]));
		for (const name of targets) {
			const variable = variableOf(spec, name);
			if (found[2]) variable.length = math(found[2]);
			if (tail.length === 1) variable.length = tail[0];
			if (tail.length === 2) {
				variable.minLength = tail[0];
				variable.length = tail[1];
			}
		}
		return true;
	}
	// "C_i は英小文字": 1文字
	if ((found = match("Mは、?(英小文字|英大文字|数字)"))) {
		const targets = list(found[1]);
		setCharset(targets, CHARSETS.find(([pattern]) => pattern.test(found![2]!))![1]);
		for (const name of targets) variableOf(spec, name).length ??= "1";
		return true;
	}

	if ((found = match("Mは長さM以上M以下の文字列"))) {
		for (const name of list(found[1])) Object.assign(variableOf(spec, name), {minLength: math(found[2]), length: math(found[3])});
		return true;
	}
	if ((found = match("Mは(?:相異なる|互いに異なる)素数"))) {
		for (const name of list(found[1])) variableOf(spec, name).prime = true;
		return distinct(math(found[1]), spec, names);
	}

	if ((found = match("MとMの長さは(?:等しい|同じ)")) || (found = match("Mの長さはMの長さと(?:等しい|同じ)"))) {
		spec.rules.push({kind: "sameLength", left: list(found[1])[0]!, right: list(found[2])[0]!});
		return true;
	}
	if ((found = match("M(?:は|は、)?(?:M)?の?(?:順列|並び替え|並べ替え)")) || (found = match("Mは、?Mを並び(?:替え|替えた|換え)(?:たもの)?"))) {
		const name = list(found[1])[0]!;
		spec.rules.push({kind: "permutation", name});
		if (found[2] !== undefined && /^\s*[({[]?\s*0\s*,/.test(math(found[2]))) variableOf(spec, name).min = "0";
		return true;
	}
	if ((found = match("M(?:の(?:各)?要素)?(?:は|はすべて|は全て)(?:(?:すべて|全て)?(?:互いに)?(?:相異なる|相違なる|異なる))(?:整数)?"))) {
		// 「L_i,R_i はすべて相異なる」は各組か全要素かを区別できない。
		const values = math(found[1]);
		if (/すべて|全て/.test(skeleton) && /_\{?i/.test(values) && !values.includes("...") && !pairOf(values)
			&& new Set(list(found[1])).size > 1) return false;
		return distinct(values, spec, names);
	}
	if ((found = match("M(?:ならば?|のとき)、?M"))) {
		const [condition, conclusion] = [math(found[1]), math(found[2])];
		if (!/!=/.test(condition)) return false;
		if (/^\s*\(/.test(conclusion)) {
			// (a_i, b_i) != (b_j, a_j) は、向きを問わず同じ組が無いこと
			const swapped = conclusion.replace(/_(\{[^}]*\}|\w+)/g, "").replace(/\s/g, "").match(/^\((\w+),(\w+)\)!=\(\2,\1\)$/);
			if (!swapped) return applyChain(conclusion, spec, names);
			spec.rules.push({kind: "distinctPairs", left: swapped[1]!, right: swapped[2]!, unordered: true});
			return true;
		}
		// i != j ならば A_i != A_j
		const sides = conclusion.split("!=").map(part => baseName(part.trim()));
		if (sides.length !== 2 || sides[0] !== sides[1]) return false;
		spec.rules.push({kind: "distinct", name: sides[0]!});
		return true;
	}

	if (match("(?:どの(?:⟨\\d+⟩(?:つ|個)の)?|任意の(?:⟨\\d+⟩(?:つ|個)の)?)(?:都市|頂点|町|街|島|部屋|マス|駅)(?:同士も|間も|の間も|から(?:どの|他の)(?:都市|頂点|町|街|島|部屋|駅)へも).*(?:行き来|到達|移動)(?:可能|できる)")) return graph({connected: true});
	if (match("Mは連結")) return graph({connected: true});
	if (match("Mは(?:頂点Mを根とした)?(?:根付き)?木(?:をなす|である|構造をなす)?")) return graph({tree: true, simple: true, connected: true});
	if (match("(?:自己(?:ループ|辺)(?:や|と|および|・))?多重辺は(?:存在しない|ない)")) return graph({simple: true});
	if ((found = match("Mは素数"))) {
		for (const name of list(found[1])) variableOf(spec, name).prime = true;
		return true;
	}
	if (match("(?:与えられる|この|入力される)?グラフは木")) return graph({tree: true, simple: true, connected: true});
	if (match("(?:与えられる|この)?グラフは(?:単純かつ連結|連結かつ単純|単純連結無向グラフ|単純な?連結無向グラフ|連結な?単純無向グラフ)")) return graph({simple: true, connected: true});
	if (match("(?:与えられる|この)?グラフは(?:単純無向グラフ|単純有向グラフ|単純グラフ|単純)")) return graph({simple: true});
	if (match("(?:与えられる|この)?グラフは連結")) return graph({connected: true});
	if (match("(?:与えられる|この)?グラフは自己(?:ループ|辺)(?:や|と|および|・)多重辺を(?:持たない|含まない)")) return graph({simple: true});

	// 総和の上限。前置きはテストケースや入力の言い方がいろいろあるので、数式を含まないものだけ認める
	if ((found = match("(?:(?:[^⟨⟩]|⟨\\d+⟩(?:つ|個)の)*?(?:テストケース|クエリ|入力|ファイル)[^⟨⟩]*?)?M(?:の長さ)?の(?:総和|和|合計)(?:は|が)、?(?:それぞれ)?M(?:以下|を超えない)"))) {
		const parts = math(found[1]).split(/[+,]/).map(part => baseName(part.replace(/\|/g, "")));
		if (!parts.every(part => names.has(part))) return false;
		const max = math(found[2]);
		if (math(found[1]).includes("+")) {
			if (math(found[1]).includes(",")) return false;
			spec.rules.push({kind: "sum", name: parts[0]!, others: parts.slice(1), max});
		} else {
			for (const name of parts) spec.rules.push({kind: "sum", name, max});
		}
		return true;
	}
	return false;
}
