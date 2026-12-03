import {option, shownWhen} from "@domain/settings/option";
import {featureToastPlaceOption} from "@domain/settings/toast-place";
import {formatMathNumber} from "@domain/statement/numeric-copy";
import {wrapperOf} from "@domain/statement/quote";
import {defineFeature} from "@application/feature/definition";
import {injectStyle} from "@ui/element";
import {collectMathTokens} from "@ui/statement/math-tokens";
import {showToast} from "@ui/toast/toast";
import css from "./string-copy.css" with {type: "text"};

const CODES = "#task-statement code";
const CLASS = "cp-string";
const COPIED_CLASS = "cp-string-copied";
const COPIED_MS = 500;
const NOTICE_DURATION_MS = 1500;

const CHOICES = [
	{value: "none", label: "stringCopy.none"},
	{value: "single", label: "stringCopy.single"},
	{value: "double", label: "stringCopy.double"},
	{value: "custom", label: "stringCopy.custom"},
] as const;
const POWER_CHOICES = [
	{value: "math", label: "stringCopy.mathOriginal"},
	{value: "operator", label: "stringCopy.mathOperator"},
	{value: "pow", label: "stringCopy.mathPow"},
	{value: "mathPow", label: "stringCopy.mathQualifiedPow"},
	{value: "stdPow", label: "stringCopy.mathStdPow"},
] as const;
const MATH_NUMBER_CHOICES = [
	{value: "decimal", label: "stringCopy.mathDecimal"},
	{value: "grouped", label: "stringCopy.mathGrouped"},
	{value: "scientific", label: "stringCopy.mathScientific"},
	...POWER_CHOICES,
] as const;
const NUMBER_CHOICES = [...CHOICES, {value: "mixed", label: "stringCopy.mixed"}] as const;
const CUSTOM_WRAPPERS = {
	before: option.text("", "stringCopy.customBefore", {paired: true}),
	after: option.text("", "stringCopy.customAfter", {paired: true}),
};

/** 複数行のコードの欄と、数式を含むコードは、文字列として扱わない。 */
function isInlineText(code: HTMLElement): boolean {
	return !code.closest("pre") && !code.querySelector(".katex, var") && (code.textContent ?? "") !== "";
}

export const stringCopy = defineFeature({
	id: "string-copy",
	title: "stringCopy.title",
	description: "stringCopy.description",
	category: "category.statement",
	defaultEnabled: true,
	routes: ["atcoder:task"],
	phase: "ready",
	options: {
		numberStyle: option.select("none", "stringCopy.numberStyle", NUMBER_CHOICES),
		numberBefore: shownWhen(CUSTOM_WRAPPERS.before, "numberStyle", "custom"),
		numberAfter: shownWhen(CUSTOM_WRAPPERS.after, "numberStyle", "custom"),
		characterStyle: option.select("single", "stringCopy.characterStyle", CHOICES),
		characterBefore: shownWhen(CUSTOM_WRAPPERS.before, "characterStyle", "custom"),
		characterAfter: shownWhen(CUSTOM_WRAPPERS.after, "characterStyle", "custom"),
		stringStyle: option.select("double", "stringCopy.stringStyle", CHOICES),
		stringBefore: shownWhen(CUSTOM_WRAPPERS.before, "stringStyle", "custom"),
		stringAfter: shownWhen(CUSTOM_WRAPPERS.after, "stringStyle", "custom"),
		mathNumbers: option.boolean(true, "stringCopy.mathNumbers"),
		mathVariables: option.boolean(true, "stringCopy.mathVariables"),
		mathNumberFormat: shownWhen(option.select("decimal", "stringCopy.mathNumberFormat", MATH_NUMBER_CHOICES), "mathNumbers", true),
		otherPowerFormat: shownWhen(option.select("math", "stringCopy.otherPowerFormat", POWER_CHOICES), "mathNumbers", true),
		largeIntegerSuffix: shownWhen(option.text("", "stringCopy.largeIntegerSuffix"), "mathNumbers", true),
		notification: {...featureToastPlaceOption, defaultValue: "off"} as const,
	},
	live: true,
	start({options, clipboard, translate}) {
		const style = injectStyle(css);
		const controller = new AbortController();
		const copy = (text: string): void => {
			clipboard.write(text);
			showToast({
				place: options.notification,
				title: translate("stringCopy.copied"),
				detail: text,
				tone: "success",
				durationMs: NOTICE_DURATION_MS,
			});
		};
		const rules = {
			number: {style: options.numberStyle, custom: {before: options.numberBefore, after: options.numberAfter}},
			character: {
				style: options.characterStyle,
				custom: {before: options.characterBefore, after: options.characterAfter},
			},
			string: {style: options.stringStyle, custom: {before: options.stringBefore, after: options.stringAfter}},
		};
		const codes = [...document.querySelectorAll<HTMLElement>(CODES)].filter(isInlineText);

		for (const code of codes) {
			const {before, after} = wrapperOf(code.textContent ?? "", rules);
			// 囲みは CSS で描く。本文を書き換えないので、問題文のコピーなどに混ざらない
			code.classList.add(CLASS);
			code.dataset["cpBefore"] = before;
			code.dataset["cpAfter"] = after;
			code.title = translate("stringCopy.hint");
			code.addEventListener("click", (event) => {
				if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
				// 範囲を選択する操作の終わりでは、クリップボードを上書きしない
				if (getSelection()?.isCollapsed === false) return;
				copy(`${before}${code.textContent ?? ""}${after}`);
				code.classList.add(COPIED_CLASS);
				setTimeout(() => code.classList.remove(COPIED_CLASS), COPIED_MS);
			}, {signal: controller.signal});
		}

		let mathFrame: HTMLElement | undefined;
		let mathFrameTimer: ReturnType<typeof setTimeout> | undefined;
		const clearMathFrame = (): void => {
			clearTimeout(mathFrameTimer);
			mathFrame?.remove();
			mathFrame = undefined;
		};
		const mathTargets = {numbers: options.mathNumbers, variables: options.mathVariables};
		const mathStatements = mathTargets.numbers || mathTargets.variables ? [...document.querySelectorAll("#task-statement")] : [];
		if (mathStatements.length > 0) {
			window.addEventListener("scroll", clearMathFrame, {capture: true, passive: true, signal: controller.signal});
			window.addEventListener("resize", clearMathFrame, {signal: controller.signal});
			for (const statement of mathStatements) {
				statement.classList.add("cp-math-copy");
				statement.addEventListener("click", (event) => {
					if (!(event instanceof MouseEvent) || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
					const target = event.target;
					if (!(target instanceof Element)) return;
					const formula = target.closest(".katex-html");
					if (!formula || target.closest("pre, a") || getSelection()?.isCollapsed === false) return;
					const token = collectMathTokens(formula.parentElement ?? formula, mathTargets)
						.find(({elements}) => elements.some((element) => element.contains(target)));
					if (!token) return;
					copy(token.kind === "number"
						? formatMathNumber(token.text, options.mathNumberFormat, options.largeIntegerSuffix, options.otherPowerFormat)
						: token.text);
					clearMathFrame();
					// KaTeX が桁ごとに描いた要素を、数値全体の枠で囲む。
					const bounds = token.elements.map((element) => element.getBoundingClientRect());
					const left = Math.min(...bounds.map((rect) => rect.left));
					const top = Math.min(...bounds.map((rect) => rect.top));
					const right = Math.max(...bounds.map((rect) => rect.right));
					const bottom = Math.max(...bounds.map((rect) => rect.bottom));
					mathFrame = document.createElement("span");
					mathFrame.classList.add("cp-math-copied", COPIED_CLASS);
					mathFrame.setAttribute("aria-hidden", "true");
					mathFrame.style.left = left + "px";
					mathFrame.style.top = top + "px";
					mathFrame.style.width = (right - left) + "px";
					mathFrame.style.height = (bottom - top) + "px";
					document.body.append(mathFrame);
					mathFrameTimer = setTimeout(clearMathFrame, COPIED_MS);
				}, {signal: controller.signal});
			}
		}

		return () => {
			clearMathFrame();
			controller.abort();
			for (const statement of mathStatements) statement.classList.remove("cp-math-copy");
			for (const code of codes) {
				code.removeAttribute("title");
				code.classList.remove(CLASS, COPIED_CLASS);
				delete code.dataset["cpBefore"];
				delete code.dataset["cpAfter"];
			}
			style.remove();
		};
	},
});
