const POWER_FUNCTIONS = {
	pow: "pow",
	mathPow: "Math.pow",
	stdPow: "std::pow",
} as const;

type PowerExpressionFormat = "math" | "operator" | keyof typeof POWER_FUNCTIONS;
type MathNumberFormat = PowerExpressionFormat | "decimal" | "grouped" | "scientific";

function scientificNotation(text: string): string {
	const sign = text.startsWith("-") ? "-" : "";
	const [whole = "", fraction = ""] = text.replace(/^[+-]/, "").split(".");
	const digits = whole + fraction;
	const first = digits.search(/[1-9]/);
	if (first < 0) return sign + "0e0";

	const significant = digits.slice(first).replace(/0+$/, "");
	const mantissa = significant.length === 1 ? significant : significant[0] + "." + significant.slice(1);
	return sign + mantissa + "e" + (whole.length - first - 1);
}

/** 数式の数値を書き換える。底が10の累乗は十進数にも展開できる。 */
export function formatMathNumber(
	text: string,
	style: MathNumberFormat,
	largeIntegerSuffix: string,
	otherPowerStyle: PowerExpressionFormat = "math",
): string {
	let result = text;
	if (text.includes("^")) {
		const power = /^([+-]?)(\d+(?:\.\d+)?)\^([+-]?\d+)$/.exec(text);
		if (!power) return text;

		const sign = power[1]!;
		const base = power[2]!;
		const exponentText = power[3]!;
		const powerStyle = base === "10" ? style : otherPowerStyle;
		if (powerStyle === "math") return text;
		if (powerStyle === "operator") {
			const operation = `${base}**${exponentText}`;
			return sign ? `${sign}(${operation})` : operation;
		}
		if (powerStyle === "pow" || powerStyle === "mathPow" || powerStyle === "stdPow") {
			return `${sign}${POWER_FUNCTIONS[powerStyle]}(${base}, ${exponentText})`;
		}
		if (powerStyle === "scientific") return sign + "1e" + BigInt(exponentText);

		const exponent = Number(exponentText);
		if (Math.abs(exponent) > 100) return text;
		result = exponent < 0 ? `${sign}0.${"0".repeat(-exponent - 1)}1` : `${sign}1${"0".repeat(exponent)}`;
	}
	if (style === "scientific" && /^[+-]?\d+(?:\.\d+)?$/.test(result)) return scientificNotation(result);
	if (!/^[+-]?\d+$/.test(result)) return result;

	const value = BigInt(result);
	const suffix = (value < -2147483648n || value > 2147483647n) ? largeIntegerSuffix : "";
	if (style === "grouped") {
		const sign = /^[+-]/.test(result) ? result[0] : "";
		const digits = sign ? result.slice(1) : result;
		result = sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, "_");
	}
	return result + suffix;
}
