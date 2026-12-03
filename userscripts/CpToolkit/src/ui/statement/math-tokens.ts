const VARIABLES = ".katex-html .mathnormal";
const LEAVES = ".katex-html .mord";
const NUMBER_PATTERN = /^\d+(\.\d+)?$/;

/** 同じ値として一緒に強調する要素のまとまり。 */
export type MathToken = {
	readonly kind: "number" | "variable";
	readonly text: string;
	readonly key: string;
	readonly elements: readonly Element[];
};

export type MathTargets = {
	readonly variables: boolean;
	readonly numbers: boolean;
};

function isPlainLeaf(element: Element | null): element is Element {
	return element !== null && element.classList.contains("mord") && element.childElementCount === 0
		&& !element.classList.contains("mathnormal");
}

function isNumberLeaf(element: Element | null): boolean {
	return isPlainLeaf(element) && NUMBER_PATTERN.test(element.textContent ?? "");
}

/** 添字や指数の付く数字は、KaTeX が数字と添字を1つの要素で包むので、その要素を返す。 */
function containerOf(leaf: Element): Element {
	const parent = leaf.parentElement;
	const wrapped = parent?.classList.contains("mord") && parent.firstElementChild === leaf
		&& leaf.nextElementSibling?.classList.contains("msupsub");
	return wrapped && parent ? parent : leaf;
}

/** 隣の要素が数字(添字を包む要素なら、その中の数字)なら返す。 */
function numberLeafAt(element: Element | null): Element | null {
	if (!element || isNumberLeaf(element)) return element;
	const first = element.firstElementChild;
	return first && isNumberLeaf(first) && containerOf(first) === element ? first : null;
}

/**
 * 問題文の数値を集める。KaTeX は「998244353」や「2.5」を1文字ずつ別の要素に描き、
 * 「10^9」は「1」と、指数を包む要素の中の「0」に分けて描くので、隣り合う要素をつなげる。
 * 指数の付く数値は指数までを1つの数値とし、指数で数値を終える。
 */
function collectNumbers(statement: Element): MathToken[] {
	const tokens: MathToken[] = [];
	const consumed = new Set<Element>();
	for (const leaf of statement.querySelectorAll(LEAVES)) {
		if (consumed.has(leaf) || !isNumberLeaf(leaf)) continue;
		let unit = containerOf(leaf);
		const previous = unit.previousElementSibling;
		const leadingPoint = isPlainLeaf(previous) && previous.textContent === "." ? previous : null;
		const preceding = (leadingPoint ?? unit).previousElementSibling;
		const sign = preceding?.textContent?.replaceAll("−", "-") ?? "";
		const unary = (sign === "-" || sign === "+") && preceding
			&& (!preceding.previousElementSibling || preceding.previousElementSibling.matches(".strut, .mopen, .mrel, .mpunct, .mbin"));
		const elements = [...(unary ? [preceding] : []), ...(leadingPoint ? [leadingPoint] : []), leaf];
		let text = (unary ? sign : "") + (leadingPoint ? "0." : "") + (leaf.textContent ?? "");
		while (unit === elements.at(-1)) {
			let next = unit.nextElementSibling;
			const point = isPlainLeaf(next) && next.textContent === "." ? next : null;
			if (point) next = point.nextElementSibling;
			const following = numberLeafAt(next);
			if (!following) break;
			if (point) {
				elements.push(point);
				text += ".";
			}
			elements.push(following);
			consumed.add(following);
			text += following.textContent ?? "";
			unit = containerOf(following);
		}
		const scripts = unit === elements.at(-1) ? null : unit.querySelector(":scope > .msupsub");
		if (scripts && !scripts.querySelector(":scope > .vlist-t2")) {
			const exponent = (scripts.textContent ?? "").replace(/[\s​]/g, "").replaceAll("−", "-");
			if (/^[-+]?\d+$/.test(exponent)) {
				for (const inner of scripts.querySelectorAll(LEAVES)) consumed.add(inner);
				text += `^${exponent}`;
				elements[elements.length - 1] = unit;
			}
		}
		tokens.push({kind: "number", text, key: `number:${text}`, elements});
	}
	return tokens;
}

export function collectMathTokens(statement: Element, targets: MathTargets): MathToken[] {
	const tokens: MathToken[] = [];
	if (targets.variables) {
		for (const element of statement.querySelectorAll(VARIABLES)) {
			const text = element.textContent ?? "";
			if (text) tokens.push({kind: "variable", text, key: `variable:${text}`, elements: [element]});
		}
	}
	if (targets.numbers) tokens.push(...collectNumbers(statement));
	return tokens;
}
