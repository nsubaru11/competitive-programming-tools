// 提出結果の通知の出し方。通知を足す機能と、サイトの通知を置き換える機能で、設定項目と見た目をそろえる。

import {option, type OptionValues} from "@domain/settings/option";
import {featureToastPlaceOption, featureToastSizeOption} from "@domain/settings/toast-place";
import {type VerdictKind, verdictKind} from "@domain/submission/verdict";
import type {Notifier} from "@application/ports/services";
import type {SubmissionResult} from "@application/submission/result-source";
import {showToast, type ToastUpdate, type VerdictDesign} from "@ui/toast/toast";

const TONES = {accepted: "success", rejected: "warning", other: "neutral"} as const satisfies Record<VerdictKind, string>;
/** デスクトップ通知の帯の色。AtCoder の判定のラベルと同じ。 */
const BAND_COLORS: Readonly<Record<VerdictKind, string>> = {accepted: "#5cb85c", rejected: "#f0ad4e", other: "#777777"};

export const announceOptions = {
	desktop: option.boolean(true, "resultNotifier.desktop"),
	notification: featureToastPlaceOption,
	size: featureToastSizeOption,
	design: option.select<VerdictDesign, "resultNotifier.design" | "resultNotifier.designTile" | "resultNotifier.designBadge" | "resultNotifier.designBand">("badge", "resultNotifier.design", [
		{value: "badge", label: "resultNotifier.designBadge"},
		{value: "tile", label: "resultNotifier.designTile"},
		{value: "band", label: "resultNotifier.designBand"},
	]),
};

type AnnounceOptions = OptionValues<typeof announceOptions>;

/** 通知の題名、説明、リンク。 */
function toastContent({title = "", metrics, url}: SubmissionResult): ToastUpdate {
	return {title, detail: metrics.filter(Boolean).join(" · "), href: url};
}

/** 画面内の通知を出す。返す関数で、同じ通知を判定の同じ別の内容（詳しい結果）に書き換える。 */
export function showResultToast(result: SubmissionResult, options: AnnounceOptions): (next: SubmissionResult) => void {
	const toast = showToast({
		place: options.notification,
		size: options.size,
		...toastContent(result),
		tone: TONES[verdictKind(result.verdict)],
		verdict: {status: result.verdict, design: options.design},
		duration: "normal",
	});
	return next => toast.update(toastContent(next));
}

/** このサイトを操作していないときは、設定に応じてデスクトップ通知を出す。 */
export function notifyDesktop({verdict, title = "", metrics, url}: SubmissionResult, options: AnnounceOptions, notifier: Notifier, tag: string): void {
	if (options.desktop && !document.hasFocus()) {
		notifier.notify({
			title: `${verdict}: ${title}`,
			text: metrics.join("  "),
			badge: {text: verdict, color: BAND_COLORS[verdictKind(verdict)]},
			url,
			tag,
		});
	}
}

/** 画面内の通知を出し、このサイトを操作していないときは、設定に応じてデスクトップ通知も出す。 */
export function announceResult(result: SubmissionResult, options: AnnounceOptions, notifier: Notifier, tag: string): void {
	showResultToast(result, options);
	notifyDesktop(result, options, notifier, tag);
}
