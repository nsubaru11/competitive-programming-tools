/** 問題文の数式(TeX と記号)を、評価できる式の形にそろえる。 */
export function normalizeTex(source: string): string {
	return source
		.replace(/\\(quad|qquad|enspace|scriptsize|footnotesize|small|large|Large)(?![A-Za-z])/g, " ")
		.replace(/\\textcolor\s*\{[a-z]+\}/g, "")
		.replace(/(\d)\{,\}(?=\d{3})/g, "$1")
		.replace(/\{,\}/g, ",")
		.replace(/\\displaystyle|\\thinspace\s*|\\,|\\!|\\;|\\left|\\right/g, "")
		.replace(/\\(?=[≤≥≦≧])/g, "")
		.replace(/\\(leqslant|leqq|leq|le)(?![a-z])/g, "<=")
		.replace(/\\(geqslant|geqq|geq|ge)(?![a-z])/g, ">=")
		.replace(/≤|≦/g, "<=")
		.replace(/≥|≧/g, ">=")
		.replace(/≠/g, "!=")
		.replace(/\\lt(?![a-z])/g, "<")
		.replace(/\\gt(?![a-z])/g, ">")
		.replace(/\\(neq|ne)(?![a-z])/g, "!=")
		.replace(/\\(times|cdot)(?![a-z])/g, "*")
		.replace(/×|·/g, "*")
		.replace(/−/g, "-")
		.replace(/\\(ldots|dots|cdots)(?![a-z])/g, "...")
		.replace(/…|⋯/g, "...")
		.replace(/\.(\s+\.){2,}/g, "...")
		.replace(/\\[dt]?frac\{([^{}]*)\}(?:\{([^{}]*)\}|(\d))/g, (_, a: string, b: string | undefined, c: string) => `((${a})/(${b ?? c}))`)
		.replace(/\\lbrace/g, "{")
		.replace(/\\rbrace/g, "}")
		.replace(/\{\\rm \{?([^{}]*)\}?\}/g, "$1")
		.replace(/\\(mathrm|textrm|text|rm|mathit|mathtt|texttt|boldsymbol|mathbf)\s*\{([^{}]*)\}/g, "$2")
		.replace(/\\lfloor/g, "floor(")
		.replace(/\\rfloor/g, ")")
		.replace(/\\(min|max)(?![a-z])/g, "$1")
		.replace(/\\vert|\\mid|\\\|/g, "|")
		.replace(/(\d) (?=\d{3}(?!\d))/g, "$1")
		.replace(/\\\{/g, "{")
		.replace(/\\\}/g, "}")
		.replace(/\\([#_])/g, "$1")
		.replace(/(<=|>=|<|>)\s*(\d{1,3}(?:,\d{3})+)(?!\d)/g, (_, op: string, digits: string) => op + digits.replace(/,/g, ""))
		.replace(/\\ /g, " ")
		.replace(/~/g, " ")
		// 「A _ i」のような添字の前後の空白
		.replace(/\s*_\s*/g, "_")
		.trim();
}

/** A_i、a_{i,j}、x_1 などの添字を落とした名前。 */
export function baseName(token: string): string {
	return token.replace(/_(\{[^}]*\}|\w+)/g, "").trim();
}

/** 式の値。知らない変数や読めない書き方があれば NaN。 */
export function evaluate(expression: string, variables: Readonly<Record<string, number>>, sequences?: ReadonlyMap<string, string[]>): number {
	const source = expression.replace(/\^\{([^}]*)\}/g, "^($1)").replace(/\s+/g, "");
	const tokens = source.match(/\d+(\.\d+)?|floor|min|max|\|[A-Za-z](_\w+)?\||[A-Za-z](_(\{[^}]*\}|\w+))?|[-+*/^(),{}]/g) ?? [];
	if (tokens.join("") !== source) return Number.NaN;
	let at = 0;
	const peek = () => tokens[at];
	const sum = (): number => {
		let value = product();
		while (peek() === "+" || peek() === "-") value = tokens[at++] === "+" ? value + product() : value - product();
		return value;
	};
	const product = (): number => {
		let value = unary();
		for (;;) {
			const token = peek();
			if (token === "*") {
				at++;
				value *= unary();
			} else if (token === "/") {
				at++;
				value /= unary();
			} else if (token !== undefined && /^[A-Za-z(\d]/.test(token)) {
				// 2N や N(N-1) のような掛け算の省略
				value *= unary();
			} else return value;
		}
	};
	const unary = (): number => peek() === "-" ? (at++, -unary()) : power();
	const power = (): number => {
		const value = atom();
		if (peek() !== "^") return value;
		at++;
		return value ** unary();
	};
	const atom = (): number => {
		const token = tokens[at++];
		if (token === undefined) return Number.NaN;
		if (token === "(" || token === "{") {
			const value = sum();
			at++;
			return value;
		}
		if (token === "floor" || token === "min" || token === "max") {
			if (tokens[at++] !== "(") return Number.NaN;
			// max(y) や min(y) の引数が単独の列なら、その列全体の値を使う。
			const column = sequences?.get(tokens[at]!);
			if (column && token !== "floor" && tokens[at + 1] === ")") {
				at += 2;
				const select = token === "max" ? Math.max : Math.min;
				return column.reduce((best, text) => select(best, Number(text)), token === "max" ? -Infinity : Infinity);
			}
			const values = [sum()];
			while (peek() === ",") {
				at++;
				values.push(sum());
			}
			if (tokens[at++] !== ")") return Number.NaN;
			return token === "floor" ? Math.floor(values[0]!) : token === "min" ? Math.min(...values) : Math.max(...values);
		}
		if (/^\d/.test(token)) return Number(token);
		// |s| は文字列の長さ
		if (token.startsWith("|")) return variables[`|${baseName(token.slice(1, -1))}|`] ?? Number.NaN;
		return variables[baseName(token)] ?? Number.NaN;
	};
	const value = sum();
	return at === tokens.length ? value : Number.NaN;
}
