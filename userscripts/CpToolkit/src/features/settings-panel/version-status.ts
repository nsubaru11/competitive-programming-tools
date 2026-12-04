import type {Translate} from "@catalog/messages";
import type {UpdateCheck, UpdateChecker, UpdateStatus} from "@application/update/update-checker";
import {changelogAnchor} from "@domain/update/version";
import {h} from "@ui/element";

/** 確認結果は専用の行に置き、フッターの操作ボタンを動かさない。 */
export function createVersionStatus(updates: UpdateChecker, translate: Translate): {feedback: HTMLElement; controls: HTMLElement} {
	const initial = updates.status();
	const changelogLink = (version: string, className: string): HTMLElement => h("a", {
		className: `button-link ${className}`,
		href: `${translate("update.changelogUrl")}#${changelogAnchor(version)}`,
		target: "_blank",
		rel: "noopener",
		textContent: translate(className === "changes-link" ? "update.changes" : "update.changelog"),
	});
	const feedback = h("div", {className: "update-feedback", role: "status", hidden: !initial.supported});
	const controls = h(
		"span",
		{className: "footer-version"},
		h("span", {className: "version-text", textContent: `v${initial.current}`}),
		changelogLink(initial.current, "changelog-link"),
	);
	const renderResult = (status: UpdateStatus, outcome?: UpdateCheck["outcome"]): void => {
		const parts: Array<HTMLElement | string> = [];
		if (outcome === "failed") parts.push(translate("update.failed"));
		if (status.latest !== null && status.downloadUrl !== null) {
			parts.push(
				h("a", {
					className: "button-link primary",
					href: status.downloadUrl,
					target: "_blank",
					rel: "noopener",
					textContent: `${translate("update.install")} v${status.latest}`,
				}),
				changelogLink(status.latest, "changes-link"),
			);
		} else if (outcome !== "failed") {
			if (status.localBuildAvailable) parts.push(translate("update.localBuildAvailable"));
			else if (status.latest !== null) parts.push(translate("update.available"));
			else if (outcome === "checked") parts.push(translate("update.upToDate"));
		}
		feedback.replaceChildren(...parts);
	};

	renderResult(initial);
	if (initial.supported) {
		const button = h("button", {type: "button", textContent: translate("update.check")});
		button.addEventListener("click", async () => {
			if (button.getAttribute("aria-disabled") === "true") return;
			// フォーカスを保ったまま、確認中の再実行を防ぐ。
			button.setAttribute("aria-disabled", "true");
			feedback.textContent = translate("update.checking");
			try {
				const result = await updates.check(Date.now(), true);
				renderResult(result, result.outcome);
			} catch {
				feedback.textContent = translate("update.failed");
			} finally {
				button.removeAttribute("aria-disabled");
			}
		});
		controls.append(button);
	}
	return {feedback, controls};
}
