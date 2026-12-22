import type {MessageKey, Translate} from "@catalog/messages";
import {isOptionOnSite, normalizeOptions, type OptionCondition} from "@domain/settings/option";
import type {Feature} from "@application/feature/definition";
import type {FeatureRuntime, FeatureStatus} from "@application/feature/runtime";
import type {FeatureSettingsStore} from "@application/settings/settings-service";
import {h} from "@ui/element";
import {createSwitch} from "@ui/form/controls";
import {createOptionField} from "./option-field";
import type {ShortcutDialog} from "./shortcut-dialog";
import {createShortcutList, type ShortcutEntry} from "./shortcut-list";

export type FeatureRowParams = {
	readonly feature: Feature;
	/** 表示しているサイトから見た設定。 */
	readonly settings: FeatureSettingsStore;
	readonly runtime: FeatureRuntime;
	readonly translate: Translate;
	/** 表示中のページのサイトなら、動作の状態を出す。ほかのサイトの状態は、このページからは分からない。 */
	readonly showStatus: boolean;
	readonly shortcutDialog: ShortcutDialog;
	readonly openDedicated?: () => void;
};

export type FeatureRow = {
	readonly element: HTMLElement;
	readonly status: () => FeatureStatus;
	refresh(): void;
};

const STATUS_MESSAGES: Readonly<Record<FeatureStatus["state"], MessageKey>> = {
	disabled: "status.disabled",
	outOfScope: "status.outOfScope",
	pending: "status.pending",
	running: "status.running",
	reloadRequired: "status.reloadRequired",
	failed: "status.failed",
};

function createOptionsSection(params: FeatureRowParams): HTMLElement | null {
	const {feature, settings, translate} = params;
	// ほかのサイトでは意味の無い項目は出さない
	const definitions = Object.entries(feature.options).filter(([, definition]) => isOptionOnSite(definition, settings.site));
	if (definitions.length === 0) return null;
	const section = h("details", {className: "feature-options"}, h("summary", {textContent: translate("settings.options")}));
	const populate = (): void => {
		if (!section.open) return;
		section.removeEventListener("toggle", populate);
		if (params.openDedicated) {
			section.append(h("button", {type: "button", textContent: translate("easyTest.settings"), onclick: params.openDedicated}));
		} else {
			section.append(createFields(params, definitions));
		}
	};
	section.addEventListener("toggle", populate);
	return section;
}

/** 機能の詳細設定の入力欄。変えた値はすぐに保存し、ほかの項目の値で決まる欄を出し入れする。 */
export function createFields(
	{feature, settings, translate, shortcutDialog}: FeatureRowParams,
	definitions: readonly [string, Feature["options"][string]][],
): HTMLElement {
	const values: Record<string, unknown> = {...normalizeOptions(feature.options, settings.storedOptions(feature.id))};
	const fields: HTMLElement[] = [];
	const shortcuts: ShortcutEntry[] = [];
	const conditional: Array<{readonly field: HTMLElement; readonly condition: OptionCondition}> = [];
	const showMatching = (): void => {
		for (const {field, condition} of conditional) field.hidden = values[condition.key] !== condition.value;
	};
	for (const [key, definition] of definitions) {
		const onChange = (value: unknown): void => {
			if (definition.shared) settings.setSharedOption(feature.id, key, value);
			else settings.setOption(feature.id, key, value);
			values[key] = value;
			showMatching();
		};
		if (definition.kind === "shortcut") {
			shortcuts.push({definition, value: String(values[key]), onChange});
			continue;
		}
		const field = createOptionField({definition, value: values[key], translate, onChange});
		if (definition.shownWhen) conditional.push({field, condition: definition.shownWhen});
		fields.push(field);
	}
	showMatching();
	if (shortcuts.length > 0) {
		fields.push(createShortcutList({entries: shortcuts, site: settings.site, translate, dialog: shortcutDialog}));
	}
	return h("div", {className: "feature-fields"}, ...fields);
}

/** 機能の一覧の1行。ON/OFF の切り替え、説明、状態、詳細設定を並べる。 */
export function createFeatureRow(params: FeatureRowParams): FeatureRow {
	const {feature, settings, runtime, translate, showStatus} = params;
	const title = translate(feature.title);
	const toggle = createSwitch(title, enabled => settings.setEnabled(feature.id, enabled));
	const statusLabel = h("span", {className: "status", hidden: !showStatus});
	const summary = h(
		"div",
		{className: "feature-summary"},
		h("div", {className: "feature-text"}, h("div", {className: "feature-title", textContent: title}), h("div", {
			className: "feature-description",
			textContent: translate(feature.description),
		})),
		statusLabel,
		toggle.element,
	);
	const optionsSection = createOptionsSection(params);
	const element = h("article", {className: "feature"}, summary);
	if (optionsSection) element.append(optionsSection);

	const status = () => runtime.statusOf(feature.id);
	return {
		element,
		status,
		refresh() {
			const current = status();
			statusLabel.textContent = translate(STATUS_MESSAGES[current.state]);
			statusLabel.dataset.state = current.state;
			statusLabel.title = current.state === "failed" ? current.message : "";
			toggle.setChecked(settings.isEnabled(feature.id, feature.defaultEnabled));
		},
	};
}
