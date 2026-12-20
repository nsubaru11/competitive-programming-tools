import type {Translate} from "@catalog/messages";
import {defaultRunnerOrder, languageCatalog, runnerCatalog} from "@catalog/tables";
import {type AclSupport, aclSupport, builtins, type Endpoint, isActive, readRunnerOrders, runnerOrder, type RunnerKey, type RunnerTarget, SERVER_NAMES, targetKey} from "@domain/execution/runner-order";
import {browserLanguage, endpointVersion} from "@application/execution/runner-versions";
import {h} from "@ui/element";
import {endpointForm} from "./endpoint";

type Targets = {acl?: (key: RunnerKey) => AclSupport | null; check?: (target: Endpoint, family: string) => Promise<string | undefined>; latest?: () => unknown; url?: string; host: string; enabled: boolean; judge: string | null; site?: string | null};

export function createRunnerOrder(value: unknown, translate: Translate, commit: (value: string) => void, targets: Targets): HTMLElement {
	let orders = readRunnerOrders(value) ?? {};
	let baseline = {...orders};
	const warning = h("small", {role: "alert"});
	if (!readRunnerOrders(value)) {
		return h("div", {className: "runner-order"}, h("p", {role: "alert", textContent: translate("easyTest.damaged")}),
			h("button", {
				type: "button", textContent: translate("easyTest.restoreOrder"), onclick(event: MouseEvent) {
					if ((targets.latest?.() ?? value) !== value) return;
					commit("{}");
					(event.currentTarget as HTMLElement).parentElement?.replaceWith(createRunnerOrder("{}", translate, commit, targets));
				}
			}));
	}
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

	function enabled({api, compiler, url}: Endpoint): Endpoint {
		return {api, compiler, url};
	}

	function endpointAddress(item: Endpoint): string {
		if (item.api === "local") return item.url;
		return item.url + (item.api === "judge0" ? "/languages/" + item.compiler : "/api/compiler/" + item.compiler + "/compile");
	}

	function linked(target: Endpoint): boolean {
		return target.api === "local" && !target.compiler && targets.enabled && !!targets.url
			&& URL.canParse(targets.url) && new URL(targets.url).href === target.url;
	}

	function populate(key: string): void {
		language.value = key;
		const reuse = h("div", {className: "reuse"});
		editor.replaceChildren(note, list, endpointForm(translate, target => {
			const current = orderOf(key);
			if (current.some(item => targetKey(item) === targetKey(target))) return false;
			if (linked(target)) return false;
			orders[key] = [...current, target];
			save();
			return true;
		}), reuse);
		render();
	}

	const control = h("div", {className: "runner-order"},
		h("div", {className: "scope"}, language, reset), warning, editor,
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

	function save(key = language.value): void {
		const latest = targets.latest ? readRunnerOrders(targets.latest()) : baseline;
		if (!latest || JSON.stringify(baseline[key]) !== JSON.stringify(latest[key])) {
			orders = {...latest ?? baseline};
			warning.textContent = translate("easyTest.conflict");
		} else {
			const changed = orders[key];
			orders = {...latest};
			if (changed) orders[key] = changed;
			else delete orders[key];
			commit(JSON.stringify(orders));
			warning.textContent = "";
		}
		baseline = {...orders};
		render();
	}

	function inherit(key: string): void {
		delete orders[key];
		save(key);
		language.focus();
	}

	function renderOverrides(): void {
		const rows = languages.filter(({id}) => orders[id]).map(({id, name}) => {
			const order = visible(id).filter(isActive).map(kind => nameOf(kind, id)).join(" → ");
			const edit = h("button", {
				type: "button", textContent: translate("easyTest.editOrder"), onclick() {
					populate(id);
					language.focus();
				}
			});
			const remove = h("button", {type: "button", textContent: translate("easyTest.inherit"), onclick: () => inherit(id)});
			return h("div", {className: "override"},
				h("div", {}, h("strong", {textContent: name}), h("div", {textContent: order})), edit, remove);
		});
		overrides.replaceChildren(...rows.length ? rows : [h("small", {textContent: translate("easyTest.noOverrides")})]);
	}

	function render(): void {
		const key = language.value;
		const order = visible(key).filter(isActive);
		const reuse = editor.querySelector(".reuse")!;
		const known = new Set(orderOf(key).map(targetKey));
		reuse.replaceChildren();
		for (const item of Object.values(orders).flat()) {
			if (typeof item === "string" || item.api !== "local" || item.compiler || linked(item) || known.has(targetKey(item))) continue;
			known.add(targetKey(item));
			reuse.append(h("button", {
				type: "button", textContent: "+ " + nameOf(item, key), onclick() {
					orders[key] = [...orderOf(key), enabled(item)];
					save();
				}
			}));
		}
		reset.textContent = translate("easyTest.inherit");
		reset.hidden = !orders[key];
		reset.onclick = () => inherit(key);
		editor.hidden = !key;
		const unused = visible(key, [...builtins, ...orderOf(key).filter(item => !isActive(item))]).filter(kind => !order.some(item => targetKey(item) === targetKey(kind)));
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
						const buttons = list.children[target]?.querySelectorAll(":scope > button") as NodeListOf<HTMLButtonElement> | undefined;
						const button = buttons?.[delta < 0 ? 0 : 1];
						(button?.disabled ? buttons?.[delta < 0 ? 1 : 0] : button)?.focus();
					},
				});
			};
			const detail = typeof kind !== "string" ? (kind.api === "local" ? translate("easyTest.addedServer") : kind.url)
				: kind === "local" ? translate("easyTest.linkedServer") : kind === "judge" ? translate("easyTest.customTest")
					: kind === "browser" ? translate("easyTest.onDevice") : translate("easyTest.external");
			const acl = key === "cpp" ? (targets.acl ?? aclSupport)(targetKey(kind)) : null;
			const info = h("div", {}, h("strong", {textContent: name}),
				h("small", {textContent: [versionOf(kind, key), detail, acl && translate(`easyTest.acl.${acl}`)].filter(Boolean).join(" · ")}));
			if (typeof kind !== "string") {
				const edit = h("button", {
					type: "button", textContent: translate("easyTest.editOrder"), onclick() {
						const form = endpointForm(translate, target => {
							if (linked(target) || orderOf(key).some(item => item !== kind && targetKey(item) === targetKey(target))) return false;
							orders[key] = orderOf(key).map(item => item === kind ? (kind.disabled ? {...target, disabled: "yes"} : target) : item);
							save();
							return true;
						}, true);
						info.replaceChildren(form);
						const input = form.querySelector("input")!;
						input.value = endpointAddress(kind);
						input.focus();
					}
				});
				const del = h("button", {
					type: "button", textContent: translate("easyTest.deleteUrl"),
					disabled: isActive(kind) && order.length < 2, onclick() {
						orders[key] = orderOf(key).filter(item => item !== kind);
						save();
					}
				});
				info.append(edit, del);
				if (kind.api === "local" && targets.check) {
					const check = targets.check;
					const status = h("small", {role: "status"});
					const probe = h("button", {
						type: "button", textContent: translate("easyTest.checkUrl"), async onclick() {
							probe.disabled = true;
							status.textContent = translate("easyTest.pending");
							try {
								status.textContent = await check(kind, key) ?? translate("easyTest.unavailable");
							} catch {
								status.textContent = translate("easyTest.connectFailed");
							} finally {
								probe.disabled = false;
							}
						}
					});
					info.append(probe, status);
				}
			}
			if (index >= order.length) {
				const enable = translate("easyTest.enableRunner");
				return h("li", {className: "inactive"}, h("span", {className: "rank", textContent: "–"}), info,
					h("button", {
						type: "button", textContent: enable, ariaLabel: name + " " + enable, onclick() {
							orders[key] = [...orderOf(key).filter(item => item !== kind), typeof kind === "string" ? kind : enabled(kind)];
							save();
						}
					}));
			}
			const remove = h("button", {
				type: "button", disabled: order.length < 2, textContent: translate("easyTest.exclude"),
				ariaLabel: name + " " + translate("easyTest.exclude"),
				onclick() {
					orders[key] = typeof kind === "string" ? orderOf(key).filter(item => item !== kind)
						: orderOf(key).map(item => item === kind ? {...kind, disabled: "yes"} : item);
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
