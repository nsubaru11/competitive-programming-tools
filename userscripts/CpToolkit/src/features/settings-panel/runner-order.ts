import type {Translate} from "@catalog/messages";
import {defaultRunnerOrder, languageCatalog, runnerCatalog} from "@catalog/tables";
import {builtins, readRunnerOrders, runnerOrder, type RunnerTarget, SERVER_NAMES, targetKey} from "@domain/execution/runner-order";
import {browserLanguage, endpointVersion} from "@application/execution/runner-versions";
import {h} from "@ui/element";
import {endpointForm} from "./endpoint";

type Targets = {url?: string; host: string; enabled: boolean; judge: string | null; site?: string | null};

export function createRunnerOrder(value: unknown, translate: Translate, commit: (value: string) => void, targets: Targets): HTMLElement {
	const orders = readRunnerOrders(value) ?? {};
	const languages = languageCatalog.families.toSorted((a, b) => a.name.localeCompare(b.name));
	const language = h("select", {ariaLabel: translate("easyTest.orderLanguage")},
		h("option", {value: "", textContent: translate("easyTest.chooseLanguage")}),
		...languages.map(({id, name}) => h("option", {value: id, textContent: name})),
	);
	const reset = h("button", {type: "button"});
	const list = h("ol");
	const overrides = h("div", {className: "overrides"});
	const note = h("small", {textContent: translate("easyTest.orderNote")});
	const editor = h("div", {className: "editor"});
	function populate(key: string): void {
		language.value = key;
		editor.replaceChildren(note, list, endpointForm(translate, target => {
			const current = orderOf(key);
			if (current.some(item => targetKey(item) === targetKey(target))) return false;
			if (target.api === "local" && !target.compiler && targets.enabled && targets.url
				&& URL.canParse(targets.url) && new URL(targets.url).href === target.url) return false;
			orders[key] = [...current, target];
			save();
			return true;
		}));
		render();
	}
	const control = h("div", {className: "runner-order"},
		h("div", {className: "scope"}, language, reset), editor,
		h("h3", {textContent: translate("easyTest.overrides")}), overrides,
	);

	function orderOf(key: string): readonly RunnerTarget[] {
		return runnerOrder(orders, key, defaultRunnerOrder(key, targets.site));
	}

	function nameOf(kind: RunnerTarget, key: string): string {
		if (typeof kind !== "string") {
			const address = kind.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
			if (kind.api === "local") return address + (kind.compiler ? " · " + kind.compiler : "");
			return SERVER_NAMES[kind.api] + " · " + address + " · " + kind.compiler;
		}
		if (kind === "godbolt" || kind === "judge0") return SERVER_NAMES[kind];
		if (kind === "paiza") return "PaizaIO";
		if (kind === "wandbox") return "Wandbox";
		if (kind === "local") return targets.host + (targets.enabled ? "" : " (OFF)");
		if (kind === "judge") return targets.judge ?? "";
		if (key === "text") return "Text";
		return browserLanguage(key)?.engine ?? "Browser";
	}

	/** 公開サーバーとブラウザ内の処理系は、使う言語の版が決まっている。 */
	function versionOf(kind: RunnerTarget, key: string): string | undefined {
		if (typeof kind !== "string") return endpointVersion(kind, key);
		if (kind === "godbolt" || kind === "judge0") return runnerCatalog.servers.find(({api}) => api === kind)?.names[key];
		if (kind === "paiza") return runnerCatalog.paiza.languages.find(entry => entry.family === key)?.label;
		return kind === "browser" ? browserLanguage(key)?.name : undefined;
	}

	function visible(key: string, kinds = orderOf(key)): RunnerTarget[] {
		return kinds.filter(kind => {
			if (kind === "judge") return targets.judge !== null;
			if (kind === "godbolt" || kind === "judge0") {
				return runnerCatalog.servers.some(({api, compilers}) => api === kind && compilers[key] !== undefined);
			}
			if (kind === "paiza") return runnerCatalog.paiza.languages.some(entry => entry.family === key);
			if (kind === "wandbox") return runnerCatalog.wandbox.families.includes(key);
			if (kind === "browser") return key === "text" || browserLanguage(key) !== undefined;
			return true;
		});
	}

	function save(): void {
		commit(JSON.stringify(orders));
		render();
	}

	function inherit(key: string): void {
		delete orders[key];
		save();
		language.focus();
	}

	function renderOverrides(): void {
		const rows = languages.filter(({id}) => orders[id]).map(({id, name}) => {
			const order = visible(id).map(kind => nameOf(kind, id)).join(" → ");
			const edit = h("button", {type: "button", textContent: translate("easyTest.editOrder"), onclick() {
				populate(id);
				language.focus();
			}});
			const remove = h("button", {type: "button", textContent: translate("easyTest.inherit"), onclick: () => inherit(id)});
			return h("div", {className: "override"},
				h("div", {}, h("strong", {textContent: name}), h("div", {textContent: order})), edit, remove);
		});
		overrides.replaceChildren(...rows.length ? rows : [h("small", {textContent: translate("easyTest.noOverrides")})]);
	}

	function render(): void {
		const key = language.value;
		const order = visible(key);
		reset.textContent = translate("easyTest.inherit");
		reset.hidden = !orders[key];
		reset.onclick = () => inherit(key);
		editor.hidden = !key;
		const unused = visible(key, builtins).filter(kind => !order.some(item => targetKey(item) === targetKey(kind)));
		list.replaceChildren(...[...order, ...unused].map((kind, index) => {
			const name = nameOf(kind, key);
			const move = (delta: number) => {
				const target = index + delta;
				const other = order[target];
				const action = translate(delta < 0 ? "easyTest.up" : "easyTest.down");
				return h("button", {
					type: "button", disabled: !other, textContent: delta < 0 ? "↑" : "↓",
					title: action, ariaLabel: name + " " + action,
					onclick() {
						if (!other) return;
						// このサイトや言語で表示しない候補の位置は変えない。
						orders[key] = orderOf(key).map(item => item === kind ? other : item === other ? kind : item);
						save();
						const buttons = list.children[target]?.querySelectorAll("button");
						const button = buttons?.[delta < 0 ? 0 : 1];
						(button?.disabled ? buttons?.[delta < 0 ? 1 : 0] : button)?.focus();
					},
				});
			};
			const detail = typeof kind !== "string" ? (kind.api === "local" ? translate("easyTest.addedServer") : kind.url)
				: kind === "local" ? translate("easyTest.linkedServer") : kind === "judge" ? translate("easyTest.customTest")
				: kind === "browser" ? translate("easyTest.onDevice") : translate("easyTest.external");
			const info = h("div", {}, h("strong", {textContent: name}),
				h("small", {textContent: [versionOf(kind, key), detail].filter(Boolean).join(" · ")}));
			if (index >= order.length) {
				const enable = translate("easyTest.enableRunner");
				return h("li", {className: "inactive"}, h("span", {className: "rank", textContent: "–"}), info,
					h("button", {type: "button", textContent: enable, ariaLabel: name + " " + enable, onclick() {
						orders[key] = [...orderOf(key), kind];
						save();
					}}));
			}
			const remove = h("button", {
				type: "button", disabled: order.length < 2, textContent: translate("easyTest.exclude"),
				ariaLabel: name + " " + translate("easyTest.exclude"),
				onclick() {
					orders[key] = orderOf(key).filter(item => item !== kind);
					save();
				},
			});
			return h("li", {}, h("span", {className: "rank", textContent: String(index + 1)}),
				info, move(-1), move(1), remove);
		}));
		renderOverrides();
	}

	language.onchange = () => populate(language.value);
	populate("");
	return control;
}
