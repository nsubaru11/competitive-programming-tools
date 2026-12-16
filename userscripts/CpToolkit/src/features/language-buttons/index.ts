import {PinnedLanguages} from "@application/execution/pinned-languages";
import {defineFeature} from "@application/feature/definition";
import {createModal} from "@ui/dialog/modal";
import type {LanguagePicker} from "@application/ports/judge-site";
import {PAGE_BUTTON_CLASS} from "@ui/button/page-button";
import {h, injectStyle} from "@ui/element";
import {gearIcon} from "@ui/icon/gear";
import barCss from "./language-bar.css" with {type: "text"};
import css from "./language-buttons.css" with {type: "text"};

const AOJ_LANGUAGE = "language-buttons:last:aoj";

/**
 * 言語欄の列は狭く、ボタンが1つずつ縦に並ぶので、フォームの行の右端(エディタの右端)まで広げる。
 * 行の幅は画面の大きさで変わるので、変わるたびに測り直す。
 */
function fitToRow(bar: HTMLElement, column: Element): void {
	const row = column.closest(".form-group") ?? column.parentElement;
	if (!row) return;
	// 監視を始めた時点でも1回呼ばれる
	new ResizeObserver(() => {
		const right = row.getBoundingClientRect().right - (parseFloat(getComputedStyle(column).paddingRight) || 0);
		const width = Math.floor(right - bar.getBoundingClientRect().left);
		bar.style.width = width > 0 ? `${width}px` : "";
	}).observe(row);
}

export const languageButtons = defineFeature({
	id: "language-buttons",
	title: "languageButtons.title",
	description: "languageButtons.description",
	category: "category.submission",
	defaultEnabled: true,
	routes: ["atcoder:task", "atcoder:submit", "atcoder:customTest", "codeforces:page", "yukicoder:problem", "aoj:page", "libraryChecker:page"],
	phase: "ready",
	options: {},
	async start(context) {
		const {judge, state, translate} = context;
		const onAtCoder = !judge || judge.id === "atcoder";
		const pinned = new PinnedLanguages(state, judge?.id);
		// サイトは #select-lang の直下の div を問題の切り替えで隠すので、span に入れる
		const bar = h("span", {className: "cp-language-bar"});
		let picker: LanguagePicker | null = null;
		let previous: string | null = null;
		const remember = (id: string): void => {
			if (judge?.id !== "aoj") return;
			previous = id;
			state.set(AOJ_LANGUAGE, id);
		};

		/** 問題を切り替えると選択欄も変わるので、そのたびに作り直す。 */
		const render = (): void => {
			if (!picker) return;
			const pinnedIds = pinned.ids();
			const currentId = picker.selectedId();
			bar.replaceChildren(...picker.languages().filter(({id}) => pinnedIds.has(id)).map(({id, label}) => h("button", {
				type: "button",
				className: `btn btn-sm ${id === currentId ? "btn-success" : "btn-default"} ${PAGE_BUTTON_CLASS}`,
				textContent: label,
				onclick: () => {
					picker?.select(id);
					// 直後に再読み込みしても残るよう、画面の描き直しを待たずに保存する。
					remember(id);
				},
			})), configButton);
		};

		const modal = createModal({
			title: translate("languageButtons.title"),
			closeLabel: translate("settings.close"),
			css,
		});
		const openConfig = (): void => {
			const pinnedIds = pinned.ids();
			const options = (picker?.languages() ?? []).map(({id, label}) => {
				const checkbox = h("input", {type: "checkbox", checked: pinnedIds.has(id)});
				checkbox.addEventListener("change", () => {
					pinned.set(id, checkbox.checked);
					render();
				});
				return h("label", {className: "language-option"}, checkbox, label);
			});
			modal.body.replaceChildren(
				h("p", {className: "language-hint", textContent: translate("languageButtons.hint")}),
				h("div", {className: "language-list"}, ...options),
			);
			modal.open();
		};

		const configButton = h(
			"button",
			{
				type: "button",
				className: `btn btn-default btn-sm ${PAGE_BUTTON_CLASS}`,
				title: translate("languageButtons.configure"),
				ariaLabel: translate("languageButtons.configure"),
				onclick: openConfig,
			},
			gearIcon(),
		);

		injectStyle(barCss);
		if (onAtCoder) {
			const container = document.querySelector("#select-lang");
			const site = await context.judgeSite();
			if (!container || !site) return;
			picker = {
				anchor: container,
				languages: () => site.languages(),
				selectedId: () => site.language()?.id ?? null,
				select: (id) => site.selectLanguage(id),
			};
			container.append(bar);
			fitToRow(bar, container);
			render();
			site.onLanguageChange(render);
			return;
		}

		let shown = "";
		let anchor: object | null = null;
		context.watchLanguagePicker((found) => {
			picker = found;
			const moved = !bar.isConnected || found.anchor !== anchor;
			if (found.anchor !== anchor) previous = null;
			anchor = found.anchor;
			if (moved) {
				const element = found.anchor as Element;
				if (found.inside) element.append(bar);
				else element.after(bar);
			}
			// 画面の変化のたびに呼ばれるので、中身が変わるときだけ作り直す
			const current = found.selectedId();
			const ids = found.languages().map(({id}) => id);
			const next = JSON.stringify([current, ids]);
			if (!moved && next === shown) return;
			shown = next;
			render();
			// AOJ の初期表示で保存値を上書きしない。選択欄ができたときに一度だけ復元する。
			if (judge?.id !== "aoj" || !current || current === previous) return;
			if (previous !== null) return remember(current);
			const saved = state.get(AOJ_LANGUAGE);
			previous = typeof saved === "string" && ids.includes(saved) ? saved : current;
			if (previous !== current) found.select(previous);
		});
	},
});
