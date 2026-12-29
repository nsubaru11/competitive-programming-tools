import type {Translate} from "@catalog/messages";
import {changelogAnchor} from "@domain/update/version";
import type {UpdateChecker} from "@application/update/update-checker";
import {h} from "@ui/element";

export type VersionStatus = {
	/** 新しいバージョンの案内。無ければ隠す。フッターの操作ボタンを動かさないよう、専用の行に置く。 */
	readonly feedback: HTMLElement;
	readonly controls: HTMLElement;
	/** 記憶している結果で案内を書き直す。通信しない。 */
	refresh(): void;
};

export function createVersionStatus(updates: UpdateChecker, translate: Translate): VersionStatus {
	const link = (className: string, href: string, textContent: string): HTMLElement => {
		return h("a", {className: `button-link ${className}`, href, target: "_blank", rel: "noopener", textContent});
	};
	const changelogUrl = (version: string): string => `${translate("update.changelogUrl")}#${changelogAnchor(version)}`;
	const {current, localBuildAvailable} = updates.status();
	const feedback = h("div", {className: "update-feedback", role: "status"});
	const show = (...parts: Array<HTMLElement | string>): void => {
		feedback.hidden = parts.length === 0;
		feedback.replaceChildren(...parts);
	};
	const refresh = (): void => {
		const {latest, downloadUrl, localBuildAvailable} = updates.status();
		if (localBuildAvailable) show(translate("update.localBuildAvailable"));
		else if (latest === null) show();
		else {
			show(`${translate("update.available")} v${latest}`, ...downloadUrl === null ? [] : [
				link("primary", downloadUrl, translate("update.install")),
				link("changes-link", changelogUrl(latest), translate("update.changes")),
			]);
		}
	};
	updates.subscribe(refresh);

	const controls = h(
		"span",
		{className: "footer-version"},
		h("span", {className: "version-text", textContent: `v${current}`}),
		link("changelog-link", changelogUrl(current), translate("update.changelog")),
	);
	if (localBuildAvailable !== null) controls.append(createLocalBuildButton(updates, translate, show, refresh));
	return {feedback, controls, refresh};
}

/** 開発版だけに出す、手元のビルドを確かめるボタン。 */
function createLocalBuildButton(updates: UpdateChecker, translate: Translate, show: (message: string) => void, refresh: () => void): HTMLElement {
	const button = h("button", {type: "button", textContent: translate("update.check")});
	button.addEventListener("click", async () => {
		if (button.getAttribute("aria-disabled") === "true") return;
		// フォーカスを保ったまま、確認中の再実行を防ぐ。
		button.setAttribute("aria-disabled", "true");
		show(translate("update.checking"));
		const {outcome, localBuildAvailable} = await updates.checkLocalBuild();
		if (outcome === "failed") show(translate("update.failed"));
		else if (localBuildAvailable) refresh();
		else show(translate("update.upToDate"));
		button.removeAttribute("aria-disabled");
	});
	return button;
}
