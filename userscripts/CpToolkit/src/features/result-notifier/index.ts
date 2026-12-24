import {defineFeature} from "@application/feature/definition";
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
			if (nextIntervalMs !== undefined) pending.postponePoll(now + nextIntervalMs);
		};

		let checking = false;
		let failures = 0;
		let stopTicker: (() => void) | null = null;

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
			if (checking || !pending.claimPoll(now, source.intervalMs)) return;
			checking = true;
			void source.check(submissions).then(outcome => {
				if (controller.signal.aborted) return true;
				report(submissions, outcome);
				return outcome.ok;
			}).catch((error: unknown) => {
				logger.debug("Could not check the results", error);
				return false;
			}).then(succeeded => {
				checking = false;
				failures = succeeded ? 0 : failures + 1;
				if (succeeded || controller.signal.aborted) return;
				const backoff = Math.min(FIRST_BACKOFF_MS * 2 ** (failures - 1), MAX_BACKOFF_MS);
				pending.postponePoll(Date.now() + backoff);
			});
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
