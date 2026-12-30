import {buildAtCoderClarificationCountUrl, buildAtCoderClarificationsUrl, safeJsonParse} from "@cp-tools/shared";
import {contestIdOf} from "@domain/page/route";
import {option} from "@domain/settings/option";
import {featureToastPlaceOption} from "@domain/settings/toast-place";
import {ClarificationCounter} from "@application/contest/clarification-counter";
import {defineFeature} from "@application/feature/definition";
import {PollReservation} from "@application/polling/poll-reservation";
import {showToast} from "@ui/toast/toast";

/** サイトが確認する間隔と同じ。 */
const POLL_INTERVAL_MS = 60 * 1000;
const TICK_INTERVAL_MS = 5000;
/** サイトと同じく、混み合う開始直後を避けて確認を始める。 */
const START_DELAY_MS = 5 * 60 * 1000;
const START_SPREAD_MS = 60 * 1000;
/** 常設のコンテストでは確認し続けない。 */
const MAX_CONTEST_MS = 30 * 24 * 60 * 60 * 1000;

/** デスクトップ通知の帯の色。AtCoder の青いラベルと同じ。 */
const BAND_COLOR = "#337ab7";

export const clarNotifier = defineFeature({
	id: "clar-notifier",
	title: "clarNotifier.title",
	description: "clarNotifier.description",
	category: "category.contest",
	defaultEnabled: true,
	routes: ["atcoder:contest"],
	phase: "ready",
	options: {
		desktop: option.boolean(true, "clarNotifier.desktop"),
		notification: featureToastPlaceOption,
	},
	live: true,
	start({options, logger, notifier, page, site, state, ticker, translate}) {
		const contestId = contestIdOf(location.pathname);
		const period = page.contestPeriod();
		const hasBadge = document.querySelector("#clar-badge") !== null;
		// 終了したコンテストでは、過去問のページを開くたびに Worker を作らないよう時計を動かさない
		const ended = !period || page.serverNow() >= period.endMs;
		if (!contestId || ended || !hasBadge || period.endMs - period.startMs > MAX_CONTEST_MS) {
			return () => undefined;
		}

		const counter = new ClarificationCounter(state);
		const reservation = new PollReservation("clar-notifier");
		let stopped = false;
		const beginAt = period.startMs + START_DELAY_MS + Math.random() * START_SPREAD_MS;

		const check = async (): Promise<void> => {
			if (!await reservation.claim(() => page.serverNow(), POLL_INTERVAL_MS, () => !stopped)) return;
			const response = await site.send({url: buildAtCoderClarificationCountUrl(contestId, period.startMs)});
			const count = safeJsonParse<unknown>(response.text, null);
			if (response.status !== 200 || typeof count !== "number") return;
			const added = counter.update(contestId, count);
			if (added === 0) return;
			const url = buildAtCoderClarificationsUrl(contestId);
			const title = translate("clarNotifier.arrived").replace("{count}", String(added));
			const text = document.querySelector(".contest-title")?.textContent?.trim() ?? contestId;
			showToast({place: options.notification, title, detail: text, tone: "info", urgent: true, href: url, duration: "long"});
			if (options.desktop && !document.hasFocus()) {
				const badge = {text: translate("clarNotifier.badge"), color: BAND_COLOR};
				notifier.notify({title, text, badge, url, tag: `clar-notifier:${contestId}:${count}`});
			}
		};

		const stopTicker = ticker.start(TICK_INTERVAL_MS, () => {
			const now = page.serverNow();
			if (now >= period.endMs) stop();
			else if (now >= beginAt && reservation.isDue(now)) void check().catch((error: unknown) => logger.debug("Could not check the clarifications", error));
		});
		const stop = (): void => {
			stopped = true;
			stopTicker();
		};
		return stop;
	},
});
