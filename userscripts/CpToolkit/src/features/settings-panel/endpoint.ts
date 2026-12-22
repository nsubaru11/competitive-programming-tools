import type {Translate} from "@catalog/messages";
import {type Endpoint, validCompiler} from "@domain/execution/runner-order";
import {h} from "@ui/element";

/** 通常は list / run の送信先。処理系を指定した URL はそのサービスの形式として読む。 */
export function parseEndpoint(raw: string): Endpoint | undefined {
	const value = raw.trim();
	const address = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(value) ? "http://" + value : value;
	if (!/^https?:\/\/[^\s?#@\\]+$/i.test(address) || !URL.canParse(address)) return;
	const url = new URL(address);
	const match = url.pathname.match(/\/(languages\/([^/]+)|api\/compiler\/([^/]+)\/compile)\/?$/);
	if (!match) return {api: "local", url: url.href, compiler: ""};
	const api = match[2] ? "judge0" : "godbolt";
	const compiler = match[2] ?? match[3]!;
	if (!validCompiler(api, compiler)) return;
	return {api, compiler, url: url.origin + url.pathname.slice(0, match.index)};
}

/** 実行先の URL を入力する欄。add は、登録済みの URL なら false を返す。 */
export function endpointForm(t: Translate, add: (endpoint: Endpoint) => boolean, editing = false): HTMLElement {
	const url = h("input", {type: "text", ariaLabel: "URL", placeholder: "http://localhost:8081", autocomplete: "off"});
	const error = h("small", {role: "alert"});
	const register = h("button", {
		type: "button", textContent: t(editing ? "easyTest.saveUrl" : "easyTest.register"), onclick() {
			const target = parseEndpoint(url.value);
			if (!target || !add(target)) {
				error.textContent = t(target ? "easyTest.duplicate" : "easyTest.invalidUrl");
				url.focus();
				return;
			}
			error.textContent = url.value = "";
		}
	});
	url.onkeydown = event => {
		if (event.key !== "Enter" || event.isComposing) return;
		event.preventDefault();
		register.click();
	};
	return h("div", {className: "endpoint"},
		h("strong", {textContent: t(editing ? "easyTest.editUrl" : "easyTest.addUrl")}),
		h("div", {}, url, register), error,
		h("small", {textContent: t("easyTest.apiNote")}),
	);
}
