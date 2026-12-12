import {watchDomChanges} from "@adapters/page/dom-changes";
import {pageGlobals} from "@adapters/page/globals";
import type {LanguagePicker} from "@application/ports/judge-site";
import type {PageBridge} from "@application/ports/page-bridge";
import {CODEFORCES_LANGUAGE_SELECT} from "./codeforces";
import {languagesOf} from "./languages";

/** AOJ の選択欄の部品(Vue)。選択肢の一覧と、項目を選ぶ処理を持つ。 */
type VueSelect = {
	readonly options: readonly {readonly value: string; readonly currentLabel: string}[];
	handleOptionSelect(option: object, byClick: boolean): void;
};

/** Library Checker の選択欄の部品(React)の引数。選択肢は子の要素として持つ。 */
type ReactSelectProps = {
	readonly children?: unknown;
	onChange?(event: {readonly target: {readonly value: string}}, child: null): void;
};

type ReactFiber = {readonly memoizedProps?: ReactSelectProps | null; readonly return?: ReactFiber | null};

type Finder = {
	find(bridge: PageBridge): LanguagePicker | null;
	/** サイトの画面で言語を選んだら report を呼ぶ。 */
	listen?(report: () => void): () => void;
};

/** 標準の選択欄を持つサイト(Codeforces、yukicoder)。 */
function nativeSelect(selector: string): Finder {
	const watched = new WeakSet<Element>();
	let notify = (): void => {};
	return {
		find(bridge) {
			const select = document.querySelector<HTMLSelectElement>(selector);
			if (!select) return null;
			if (!watched.has(select)) {
				watched.add(select);
				bridge.onChange(select, () => notify());
			}
			return {
				anchor: select,
				languages: () => languagesOf(select),
				selectedId: () => select.value || null,
				select(id) {
					select.value = id;
					bridge.triggerChange(select);
					notify();
				},
			};
		},
		listen(report) {
			notify = report;
			return () => {
				notify = () => {};
			};
		},
	};
}

/** 画面の部品で作った選択欄は、項目のクリックで選択を知る。 */
function onOptionClick(option: string): (report: () => void) => () => void {
	return (report) => {
		const listener = (event: Event): void => {
			// 選んだ値が画面に反映されてから呼ぶ
			if (event.target instanceof Element && event.target.closest(option)) setTimeout(report);
		};
		document.addEventListener("click", listener, true);
		return () => document.removeEventListener("click", listener, true);
	};
}

const aoj: Finder = {
	find() {
		// 部品の中身は、ページ側の要素からしか読めない
		const element = pageGlobals().document?.querySelector<Element & {__vue__?: VueSelect}>("#editorTop .el-select");
		const vue = element?.__vue__;
		const header = element?.closest(".editorHaeder");
		if (!element || !vue || !header) return null;
		return {
			// 見出しの欄は高さが固定なので、ボタンは欄の下に置く
			anchor: header,
			languages: () => vue.options.map(({value, currentLabel}) => ({id: value, label: currentLabel})),
			selectedId() {
				const shown = element.querySelector("input")?.value;
				return vue.options.find(({currentLabel}) => currentLabel === shown)?.value ?? null;
			},
			select(id) {
				const option = vue.options.find(({value}) => value === id);
				if (option) vue.handleOptionSelect(option, true);
			},
		};
	},
	listen: onOptionClick(".el-select-dropdown__item"),
};

/** element を描いた部品をさかのぼって、選択欄の引数を返す。 */
function reactSelectProps(element: Element): ReactSelectProps | null {
	const key = Object.keys(element).find((name) => name.startsWith("__reactFiber"));
	let fiber = key ? (element as unknown as Record<string, ReactFiber>)[key] : null;
	for (; fiber; fiber = fiber.return) {
		const props = fiber.memoizedProps;
		if (props?.onChange && props.children) return props;
	}
	return null;
}

const libraryChecker: Finder = {
	find() {
		const combobox = pageGlobals().document?.querySelector('form [role="combobox"]');
		const control = combobox?.closest(".MuiFormControl-root");
		if (!combobox || !control) return null;
		const items = [reactSelectProps(combobox)?.children].flat(2) as {props?: {value?: unknown; children?: unknown}}[];
		return {
			anchor: control,
			languages: () => items.flatMap((item) => {
				const {value, children} = item?.props ?? {};
				return typeof value === "string" && value && typeof children === "string" ? [{id: value, label: children}] : [];
			}),
			selectedId: () => combobox.parentElement?.querySelector("input")?.value || null,
			select(id) {
				// 引数は描き直すたびに作り直されるので、押した時点のものを使う
				reactSelectProps(combobox)?.onChange?.({target: {value: id}}, null);
			},
		};
	},
	listen: onOptionClick('[role="option"]'),
};

const FINDERS: Readonly<Record<string, () => Finder>> = {
	aoj: () => aoj,
	libraryChecker: () => libraryChecker,
	codeforces: () => nativeSelect(CODEFORCES_LANGUAGE_SELECT),
	yukicoder: () => nativeSelect("#lang"),
};

/**
 * サイトの言語の選択欄を、画面や選択が変わるたびに知らせる。AtCoder は JudgeSite で扱うので含めない。
 * サイトの操作(JudgeSite)は Codeforces の画面に入力欄を足すので、ここでは作らない。
 */
export function watchLanguagePicker(
	judgeId: string | undefined,
	bridge: PageBridge,
	listener: (picker: LanguagePicker) => void,
): () => void {
	const finder = judgeId === undefined ? undefined : FINDERS[judgeId]?.();
	if (!finder) return () => {};
	const report = (): void => {
		const picker = finder.find(bridge);
		if (picker) listener(picker);
	};
	const stopListening = finder.listen?.(report);
	const stopWatching = watchDomChanges(report);
	report();
	return () => {
		stopListening?.();
		stopWatching();
	};
}
