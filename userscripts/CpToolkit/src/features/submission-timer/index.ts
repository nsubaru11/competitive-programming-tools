import {defineFeature} from "@application/feature/definition";
import {PAGE_BUTTON_CLASS} from "@ui/button/page-button";
import {createModal} from "@ui/dialog/modal";
import {h, injectStyle} from "@ui/element";
import formCss from "@ui/form/form.css" with {type: "text"};
import css from "./submission-timer.css" with {type: "text"};

const MINUTE_MS = 60_000;
/** 1回の setTimeout で待つ時間の上限。ブラウザが受け付ける最大値（2^31 - 1 ミリ秒）より短くする。 */
const MAX_TIMEOUT_MS = 24 * 60 * MINUTE_MS;

export const submissionTimer = defineFeature({
	id: "submission-timer",
	title: "submissionTimer.title",
	description: "submissionTimer.description",
	category: "category.submission",
	defaultEnabled: false,
	routes: ["atcoder:task"],
	phase: "ready",
	options: {},
	start({translate}) {
		const submitButton = document.querySelector<HTMLElement>("#submit");
		if (!submitButton) return;

		let timer: ReturnType<typeof setTimeout> | undefined;
		const modal = createModal({
			title: translate("submissionTimer.title"),
			closeLabel: translate("settings.close"),
			css: formCss,
		});
		const minutes = h("input", {type: "number", min: "1"});
		const info = h("p");
		// 入力画面を閉じても予約中と分かるように、右下の時計の上に予定の時刻を出す
		injectStyle(css);
		const reservedAt = h("span");
		const reservation = h("button", {type: "button", className: "cp-submission-reservation", hidden: true, onclick: () => modal.open()},
			h("span", {textContent: translate("submissionTimer.title")}), reservedAt);
		document.body.append(reservation);
		const cancel = (): void => {
			clearTimeout(timer);
			timer = undefined;
			reservation.hidden = true;
			info.textContent = translate("submissionTimer.canceled");
		};
		// setTimeout の待ち時間は 32 ビットの整数（約 24.8 日）までで、超えるとすぐに動く。
		// 予定の時刻を覚えておき、上限より短い待ちを繰り返して、その時刻に提出する。
		const waitUntil = (dueAt: number): void => {
			const remaining = dueAt - Date.now();
			timer = remaining > 0
				? setTimeout(() => waitUntil(dueAt), Math.min(remaining, MAX_TIMEOUT_MS))
				: undefined;
			if (remaining > 0) return;
			reservation.hidden = true;
			submitButton.click();
		};
		const schedule = (): void => {
			const value = minutes.valueAsNumber;
			clearTimeout(timer);
			const dueAt = Date.now() + value * MINUTE_MS;
			const due = new Date(dueAt);
			// 日時として表せない先（Invalid Date）も、ほかの無効な入力と同じく予約しない
			if (!(value > 0) || Number.isNaN(due.getTime())) {
				cancel();
				return;
			}
			waitUntil(dueAt);
			// 今日でなければ、日付も示す
			const at = due.toDateString() === new Date().toDateString() ? due.toLocaleTimeString() : due.toLocaleString();
			info.textContent = translate("submissionTimer.scheduled").replace("{time}", at);
			reservedAt.textContent = at;
			reservation.hidden = false;
		};
		modal.body.append(
			h("label", {className: "field"}, h("span", {
				className: "field-label",
				textContent: translate("submissionTimer.minutes"),
			}), minutes),
			info,
		);
		modal.footer.append(
			h("button", {type: "button", textContent: translate("submissionTimer.set"), onclick: schedule}),
			h("button", {type: "button", textContent: translate("submissionTimer.cancel"), onclick: cancel}),
		);

		const openButton = h("button", {
			type: "button",
			className: `btn btn-default cp-row ${PAGE_BUTTON_CLASS}`,
			textContent: translate("submissionTimer.title"),
			onclick: () => modal.open(),
		});
		submitButton.after(openButton);
	},
});
