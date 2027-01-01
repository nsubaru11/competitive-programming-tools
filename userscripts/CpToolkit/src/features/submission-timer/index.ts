import {formatClock} from "@domain/contest/virtual";
import {defineFeature} from "@application/feature/definition";
import {PAGE_BUTTON_CLASS} from "@ui/button/page-button";
import {createModal} from "@ui/dialog/modal";
import {h, injectStyle} from "@ui/element";
import formCss from "@ui/form/form.css" with {type: "text"};
import {showActionWarning} from "@ui/toast/toast";
import css from "./submission-timer.css" with {type: "text"};

const MINUTE_MS = 60_000;
/** 1回の setTimeout で待つ時間の上限。ブラウザが受け付ける最大値（2^31 - 1 ミリ秒）より短くする。 */
const MAX_TIMEOUT_MS = 24 * 60 * MINUTE_MS;
const DISPLAY_INTERVAL_MS = 200;
/** 予定からこの時間以上遅れたら、提出しない。 */
const LATE_LIMIT_MS = MINUTE_MS;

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
		let display: ReturnType<typeof setInterval> | undefined;
		const modal = createModal({
			title: translate("submissionTimer.title"),
			closeLabel: translate("settings.close"),
			css: formCss,
		});
		const minutes = h("input", {type: "number", min: "1"});
		const info = h("p");
		// 入力画面を閉じても予約中と分かるように、右下の時計の上に残り時間を出す
		injectStyle(css);
		const remaining = h("span");
		const reservation = h("button", {type: "button", className: "cp-submission-reservation", hidden: true, onclick: () => modal.open()},
			h("span", {textContent: translate("submissionTimer.remaining")}), remaining);
		document.body.append(reservation);
		const stop = (): void => {
			clearTimeout(timer);
			clearInterval(display);
			reservation.hidden = true;
		};
		const cancel = (): void => {
			stop();
			info.textContent = translate("submissionTimer.canceled");
		};
		/** 予定の時刻を過ぎていれば予約を終え、true を返す。スリープなどで大きく遅れたら提出しない。 */
		const finishIfDue = (dueAt: number): boolean => {
			const late = Date.now() - dueAt;
			if (late < 0) return false;
			stop();
			if (late < LATE_LIMIT_MS) {
				submitButton.click();
				return true;
			}
			const detail = translate("submissionTimer.missed");
			info.textContent = detail;
			const warn = (): void => showActionWarning({place: "inherit", title: translate("submissionTimer.title"), detail});
			// 裏のタブで出すと、戻る前に消えてしまう
			if (document.hidden) document.addEventListener("visibilitychange", warn, {once: true});
			else warn();
			return true;
		};
		// setTimeout の待ち時間は 32 ビットの整数（約 24.8 日）までで、超えるとすぐに動く。
		// 予定の時刻を覚えておき、上限より短い待ちを繰り返して、その時刻に提出する。
		// 裏のタブでは短い間隔のタイマーが間引かれるので、残り時間の表示とは分ける。
		const waitUntil = (dueAt: number): void => {
			timer = setTimeout(() => {
				if (!finishIfDue(dueAt)) waitUntil(dueAt);
			}, Math.min(dueAt - Date.now(), MAX_TIMEOUT_MS));
		};
		const showRemaining = (dueAt: number): void => {
			const text = formatClock(dueAt - Date.now());
			if (remaining.textContent !== text) remaining.textContent = text;
		};
		const schedule = (): void => {
			const value = minutes.valueAsNumber;
			const dueAt = Date.now() + value * MINUTE_MS;
			const due = new Date(dueAt);
			// 日時として表せない先（Invalid Date）も、ほかの無効な入力と同じく予約しない
			if (!(value > 0) || Number.isNaN(due.getTime())) {
				cancel();
				return;
			}
			stop();
			waitUntil(dueAt);
			showRemaining(dueAt);
			display = setInterval(() => {
				// スリープで待ちが延びても、表示が 0 になったら予約を終える
				if (!finishIfDue(dueAt)) showRemaining(dueAt);
			}, DISPLAY_INTERVAL_MS);
			// 今日でなければ、日付も示す
			const at = due.toDateString() === new Date().toDateString() ? due.toLocaleTimeString() : due.toLocaleString();
			info.textContent = translate("submissionTimer.scheduled").replace("{time}", at);
			reservation.hidden = false;
		};
		modal.body.append(
			h("label", {className: "field"}, h("span", {
				className: "field-label",
				textContent: translate("submissionTimer.minutes"),
			}), minutes),
			h("p", {textContent: translate("submissionTimer.caution")}),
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
