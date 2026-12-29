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
	const {current} = updates.status();
	const feedback = h("div", {className: "update-feedback", role: "status"});
	const refresh = (): void => {
		const {latest, downloadUrl} = updates.status();
		feedback.hidden = latest === null;
		feedback.replaceChildren(...latest === null ? [] : [`${translate("update.available")} v${latest}`]);
		if (latest === null || downloadUrl === null) return;
		feedback.append(
			link("primary", downloadUrl, translate("update.install")),
			link("changes-link", changelogUrl(latest), translate("update.changes")),
		);
	};
	updates.subscribe(refresh);

	const controls = h(
		"span",
		{className: "footer-version"},
		h("span", {className: "version-text", textContent: `v${current}`}),
		link("changelog-link", changelogUrl(current), translate("update.changelog")),
	);
	return {feedback, controls, refresh};
}
