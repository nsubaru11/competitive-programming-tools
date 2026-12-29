import {defineFeature} from "@application/feature/definition";
import {PollReservation} from "@application/polling/poll-reservation";
import {type PendingSubmission, PendingSubmissions} from "@application/submission/pending-submissions";
import type {CheckOutcome, SubmissionResult} from "@application/submission/result-source";
import {announceOptions, announceResult} from "./announce";

/** 確認の時刻を逃さないよう、間隔より短い周期で調べる。 */
const TICK_INTERVAL_MS = 100;
/** 確認に失敗したときの待ち時間。失敗が続くほど長くする。 */
const FIRST_BACKOFF_MS = 5000;
const MAX_BACKOFF_MS = 60_000;

export const resultNotifier = defineFeature({
	id: "result-notifier",
	title: "resultNotifier.title",
	description: "resultNotifier.description",
	category: "category.submission",
	// 判定の通知が無いサイトに通知を足す。もともと通知のあるサイトは、置き換えの機能（design.ts）が扱う
	defaultEnabled: ["atcoder"],
	routes: ["atcoder:page", "atcoder:home", "aoj:page", "libraryChecker:page", "libraryChecker:submission"],
	phase: "ready",
	options: announceOptions,
	live: true,
	start({options, logger, notifier, resultSource, state, ticker}) {
		const source = resultSource();
		if (!source) return () => undefined;
		const pending = new PendingSubmissions(state, source.site);
		const reservation = new PollReservation("result-notifier");

		const notify = (submission: PendingSubmission, result: SubmissionResult): void => {
			announceResult({...result, title: submission.taskName || (result.title ?? "")}, options, notifier, `result-notifier:${submission.id}`);
		};

		const report = (submissions: readonly PendingSubmission[], {finished, dropped = [], nextIntervalMs}: CheckOutcome): void => {
			const now = Date.now();
			// 同時に確認した別のタブが先に通知していれば、重ねて通知しない
			const waiting = new Set(pending.list(now).map(submission => submission.id));
			const notified = submissions.flatMap(submission => {
				const result = finished.get(submission.id);
				if (!result || !waiting.has(submission.id)) return [];
				notify(submission, result);
				return [submission.id];
			});
			pending.remove([...notified, ...dropped], now);
			if (nextIntervalMs !== undefined) reservation.postpone(now + nextIntervalMs);
		};

		let checking = false;
		let failures = 0;
		let stopTicker: (() => void) | null = null;

		/** 確認する提出。ほかのタブに任せるときは空。 */
		const claim = async (): Promise<readonly PendingSubmission[]> => {
			let submissions: readonly PendingSubmission[] = [];
			const claimed = await reservation.claim(Date.now, source.intervalMs, () => {
				const now = Date.now();
				if (controller.signal.aborted || (!document.hasFocus() && pending.isFocusedElsewhere(now))) return false;
				submissions = pending.list(now);
				return submissions.length > 0;
			});
			return claimed ? submissions : [];
		};

		const check = async (): Promise<void> => {
			checking = true;
			try {
				const submissions = await claim();
				if (submissions.length === 0) return;
				const outcome = await source.check(submissions);
				if (controller.signal.aborted) return;
				report(submissions, outcome);
				if (outcome.ok) {
					failures = 0;
					return;
				}
			} catch (error) {
				logger.debug("Could not check the results", error);
			} finally {
				checking = false;
			}
			if (controller.signal.aborted) return;
			failures += 1;
			reservation.postpone(Date.now() + Math.min(FIRST_BACKOFF_MS * 2 ** (failures - 1), MAX_BACKOFF_MS));
		};

		const poll = (): void => {
			if (controller.signal.aborted) return;
			const now = Date.now();
			const submissions = pending.list(now);
			if (submissions.length === 0) {
				stopTicker?.();
				stopTicker = null;
				return;
			}
			stopTicker ??= ticker.start(TICK_INTERVAL_MS, poll);
			if (document.hasFocus()) pending.markFocused(now);
			else if (pending.isFocusedElsewhere(now)) return;
			if (!checking && reservation.isDue(now)) void check();
		};

		const controller = new AbortController();
		window.addEventListener("blur", () => pending.clearFocus(), {signal: controller.signal});
		const unsubscribe = pending.subscribe(poll);
		const stopWatching = source.watch(submissions => {
			if (controller.signal.aborted || submissions.length === 0) return;
			pending.add(submissions, Date.now());
			poll();
		});
		if (!stopTicker) poll();

		return () => {
			controller.abort();
			unsubscribe();
			stopWatching();
			stopTicker?.();
			stopTicker = null;
		};
	},
});
