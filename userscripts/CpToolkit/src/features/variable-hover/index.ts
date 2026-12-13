import {collectMathTokens, type MathTargets} from "@ui/statement/math-tokens";
import {option} from "@domain/settings/option";
import {defineFeature} from "@application/feature/definition";
import {injectStyle} from "@ui/element";
import css from "./variable-hover.css" with {type: "text"};

const HIGHLIGHT_CLASS = "cp-variable";
const PINNED_CLASS = "cp-variable-pinned";

function isPinClick(event: Event): event is MouseEvent {
	return event instanceof MouseEvent && event.button === 0 && event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey
		&& event.target instanceof Element && !event.target.closest("a");
}

/** 1つの問題文の中で、同じ変数や数値を強調する。強調と固定を解除する関数を返す。 */
function watchStatement(statement: Element, targets: MathTargets, signal: AbortSignal): () => void {
	let pinned: string | null = null;
	let highlighted: readonly Element[] = [];
	let cached: ReturnType<typeof collectMathTokens> | undefined;
	let observer: MutationObserver | undefined;
	const invalidate = (): void => {
		cached = undefined;
		observer?.disconnect();
	};
	signal.addEventListener("abort", invalidate, {once: true});

	const tokenAt = (target: EventTarget | null) => {
		if (!(target instanceof Element) || !target.closest(".katex-html .mord")) return null;
		// 最初に指したときだけ収集し、KaTeX が描き直したら次の操作で読み直す。
		if (observer?.takeRecords().length) invalidate();
		if (!cached) {
			cached = collectMathTokens(statement, targets);
			observer ??= new MutationObserver(invalidate);
			observer.observe(statement, {subtree: true, childList: true, characterData: true, attributeFilter: ["class"]});
		}
		const tokens = cached;
		const token = tokens.find(({elements}) => elements.some((element) => element.contains(target)));
		return token ? {key: token.key, tokens} : null;
	};

	const highlight = (key: string | null, tokens: ReturnType<typeof collectMathTokens> = []): void => {
		if (observer?.takeRecords().length) invalidate();
		for (const element of highlighted) element.classList.remove(HIGHLIGHT_CLASS, PINNED_CLASS);
		highlighted = key === null ? [] : tokens
			.filter((token) => token.key === key)
			.flatMap(({elements}) => elements);
		const names = pinned === null ? [HIGHLIGHT_CLASS] : [HIGHLIGHT_CLASS, PINNED_CLASS];
		for (const element of highlighted) element.classList.add(...names);
		// 自分が付け外ししたクラスの変更だけを捨てる。
		observer?.takeRecords();
	};

	statement.addEventListener("mouseover", (event) => {
		if (pinned !== null) return;
		const match = tokenAt(event.target);
		if (match) highlight(match.key, match.tokens);
	}, {signal});
	statement.addEventListener("mouseout", (event) => {
		if (pinned !== null || !(event.target instanceof Element)) return;
		const target = event.target;
		if (highlighted.some((element) => element.contains(target))) highlight(null);
	}, {signal});
	statement.addEventListener("mousedown", (event) => {
		// Shift＋クリックが、ブラウザの範囲選択と重ならないようにする。
		if (isPinClick(event) && tokenAt(event.target)) event.preventDefault();
	}, {signal});
	statement.addEventListener("click", (event) => {
		if (!isPinClick(event)) return;
		const match = tokenAt(event.target);
		if (!match) return;
		event.preventDefault();
		pinned = match.key === pinned ? null : match.key;
		highlight(match.key, match.tokens);
	}, {signal});

	return () => {
		pinned = null;
		highlight(null);
	};
}

export const variableHover = defineFeature({
	id: "variable-hover",
	title: "variableHover.title",
	description: "variableHover.description",
	category: "category.statement",
	defaultEnabled: true,
	routes: ["atcoder:task", "atcoder:tasksPrint"],
	phase: "ready",
	options: {
		variables: option.boolean(true, "variableHover.variables"),
		numbers: option.boolean(true, "variableHover.numbers"),
	},
	live: true,
	start({options}) {
		// 問題の一括表示のページには、問題ごとに同じ ID の問題文がある
		const statements = [...document.querySelectorAll("#task-statement")];
		if (statements.length === 0 || (!options.variables && !options.numbers)) return () => undefined;

		const style = injectStyle(css);
		const controller = new AbortController();
		const {signal} = controller;
		const clearers = statements.map((statement) => watchStatement(statement, options, signal));
		const clearAll = (): void => {
			for (const clear of clearers) clear();
		};
		document.addEventListener("keydown", (event) => {
			if (event.key === "Escape") clearAll();
		}, {signal});

		return () => {
			controller.abort();
			clearAll();
			style.remove();
		};
	},
});
