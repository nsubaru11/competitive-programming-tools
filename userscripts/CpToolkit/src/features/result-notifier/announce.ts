// 提出結果の通知の出し方。通知を足す機能と、サイトの通知を置き換える機能で、設定項目と見た目をそろえる。

import {option, type OptionValues} from "@domain/settings/option";
import {featureToastPlaceOption, featureToastSizeOption} from "@domain/settings/toast-place";
import {type VerdictKind, verdictKind} from "@domain/submission/verdict";
import type {Notifier} from "@application/ports/services";
import type {SubmissionResult} from "@application/submission/result-source";
import {showToast, type VerdictDesign} from "@ui/toast/toast";

const TOAST_DURATION_MS = 10_000;
const TONES = {accepted: "success", rejected: "warning", other: "neutral"} as const satisfies Record<VerdictKind, string>;

export const announceOptions = {
	desktop: option.boolean(true, "resultNotifier.desktop"),
	notification: featureToastPlaceOption,
	size: featureToastSizeOption,
	design: option.select<VerdictDesign, "resultNotifier.design" | "resultNotifier.designTile" | "resultNotifier.designBadge" | "resultNotifier.designBand">("tile", "resultNotifier.design", [
		{value: "tile", label: "resultNotifier.designTile"},
		{value: "badge", label: "resultNotifier.designBadge"},
		{value: "band", label: "resultNotifier.designBand"},
	]),
};

/** 画面内の通知を出す。このサイトを操作していないときは、設定に応じてデスクトップ通知も出す。 */
export function announceResult(
	{verdict, title = "", metrics, url}: SubmissionResult,
	options: OptionValues<typeof announceOptions>,
	notifier: Notifier,
	tag: string,
): void {
	showToast({
		place: options.notification,
		size: options.size,
		title,
		detail: metrics.filter(Boolean).join(" ・ "),
		tone: TONES[verdictKind(verdict)],
		verdict: {status: verdict, design: options.design},
		href: url,
		durationMs: TOAST_DURATION_MS,
	});
	if (options.desktop && !document.hasFocus()) {
		notifier.notify({title: `${verdict}: ${title}`, text: metrics.join("  "), url, tag});
	}
}
