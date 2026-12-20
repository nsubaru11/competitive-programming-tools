import type {RunnerCatalogService} from "@application/execution/runner-catalog";
import {type RunnerKey, storedOrderValue} from "@domain/execution/runner-order";
import {isOptionOnSite, normalizeOptions} from "@domain/settings/option";
import {localRunnerSettings as localRunner} from "@domain/settings/local-runner";
import {createModal} from "@ui/dialog/modal";
import {h} from "@ui/element";
import formCss from "@ui/form/form.css" with {type: "text"};
import {createFields, type FeatureRowParams} from "./feature-row";
import {createRunnerOrder} from "./runner-order";
import panelCss from "./settings-panel.css" with {type: "text"};
import css from "./easy-test-settings.css" with {type: "text"};

/** 下部パネルと設定のサイト別タブで、同じ保存先と編集画面を使う。 */
export function openEasyTestSettings(params: FeatureRowParams, siteName: string, runners?: RunnerCatalogService): void {
	const {feature, settings, translate, showStatus, runtime} = params;
	const modal = createModal({
		title: [translate("easyTest.settings"), siteName].filter(Boolean).join(" · "),
		closeLabel: translate("settings.close"),
		css: [formCss, panelCss, css].join("\n"),
	});
	const {url} = normalizeOptions(localRunner.options, settings.storedOptions(localRunner.id));
	const latest = () => storedOrderValue(settings.storedOptions(feature.id));
	const editor = createRunnerOrder(latest(), translate, value => settings.setOption(feature.id, "runnerOrder", value), {
		...(runners && {check: runners.checkEndpoint.bind(runners), acl: (key: RunnerKey) => runners.acl.support(key)}),
		latest, url: String(url),
		host: URL.canParse(String(url)) ? new URL(String(url)).host : translate("settings.invalidValue"),
		enabled: settings.isEnabled(localRunner.id, localRunner.defaultEnabled),
		judge: settings.site === "atcoder" ? siteName || "AtCoder" : null,
		site: settings.site,
	});
	const others = Object.entries(feature.options).filter(([key, option]) => key !== "runnerOrder" && isOptionOnSite(option, settings.site));
	modal.body.append(
		h("h3", {textContent: translate("easyTest.order")}),
		h("p", {className: "order-description", textContent: translate("easyTest.orderDescription")}),
		editor,
		h("h3", {textContent: translate("easyTest.otherSettings")}), createFields(params, others),
	);
	const notice = h("span", {className: "notice", textContent: translate("settings.reloadNotice")});
	const refresh = () => {
		notice.hidden = runtime.statusOf(feature.id).state !== "reloadRequired";
	};
	if (showStatus) {
		modal.footer.append(h("button", {type: "button", textContent: translate("settings.reload"), onclick: () => location.reload()}), notice);
		modal.body.addEventListener("click", refresh);
		modal.body.addEventListener("change", refresh);
		refresh();
	} else {
		modal.footer.hidden = true;
	}
	modal.element.addEventListener("close", () => {
		const root = modal.element.getRootNode();
		if (root instanceof ShadowRoot) root.host.remove();
	}, {once: true});
	modal.open();
}
