import type {Logger} from "@cp-tools/shared";
import type {Locale} from "@catalog/messages";
import type {ContestLists, ContestMark, LatestContest, ScheduledContest} from "@domain/contest/latest";
import {type Guard, isArrayOf, isNumber, isObjectOf, isString} from "@domain/validation/guards";
import {type KeyValueStore, readStored} from "@application/ports/key-value-store";
import type {HttpClient} from "@application/ports/services";

const CACHE_KEY = "latest-contests:cache";
const HOME_URL = "/home";
const CONTESTS_URL = "/contests/";
const MINUTE_MS = 60 * 1000;

type Cache = ContestLists & {
	readonly fetchedAt: number;
	/** コンテスト名はページの言語で変わる。 */
	readonly locale: string;
};

const contestFields = {
	id: isString,
	name: isString,
	marks: isArrayOf(isObjectOf<ContestMark>({text: isString, className: isString, title: isString})),
};

const isCache: Guard<Cache> = isObjectOf<Cache>({
	fetchedAt: isNumber,
	locale: isString,
	next: isArrayOf(isObjectOf<LatestContest>(contestFields)),
	schedule: isArrayOf(isObjectOf<ScheduledContest>({...contestFields, startMs: isNumber, endMs: isNumber})),
});

/** ホームの「次のコンテスト」の表と、コンテスト一覧の開催中と予定の表を読む。読めなかった方は空にする。 */
export async function loadLatestContests(
	cacheMinutes: number,
	{site, state, logger, parseNext, parseSchedule, now, locale}: {
		site: HttpClient;
		state: KeyValueStore;
		logger: Logger;
		parseNext: (html: string) => readonly LatestContest[];
		parseSchedule: (html: string) => readonly ScheduledContest[];
		now: number;
		locale: Locale;
	},
): Promise<ContestLists> {
	const cache = readStored<Cache | null>(state, CACHE_KEY, isCache, null);
	if (cache?.locale === locale && now - cache.fetchedAt < cacheMinutes * MINUTE_MS) return cache;

	const load = async <T>(url: string, parse: (html: string) => readonly T[]): Promise<readonly T[]> => {
		try {
			const response = await site.send({url});
			if (response.status !== 200) throw new Error(`Failed to load ${url}`);
			return parse(response.text);
		} catch (error) {
			logger.debug("Could not load the contests", error);
			return [];
		}
	};
	const [next, schedule] = await Promise.all([load(HOME_URL, parseNext), load(CONTESTS_URL, parseSchedule)]);
	// 片方でも読めなかった結果は記憶せず、次に開いたときに取り直す
	if (next.length > 0 && schedule.length > 0) state.set(CACHE_KEY, {fetchedAt: now, locale, next, schedule});
	return {next, schedule};
}
