import type {Locale} from "@catalog/messages";
import type {ContestMark, LatestContest} from "@domain/contest/latest";
import {type Guard, isArrayOf, isNumber, isObjectOf, isString} from "@domain/validation/guards";
import {type KeyValueStore, readStored} from "@application/ports/key-value-store";
import type {HttpClient} from "@application/ports/services";

const CACHE_KEY = "latest-contests:cache";
const HOME_URL = "/home";
const MINUTE_MS = 60 * 1000;

type Cache = {
	readonly fetchedAt: number;
	/** コンテスト名はページの言語で変わる。 */
	readonly locale: string;
	readonly contests: readonly LatestContest[];
};

const isCache: Guard<Cache> = isObjectOf<Cache>({
	fetchedAt: isNumber,
	locale: isString,
	contests: isArrayOf(isObjectOf<LatestContest>({
		id: isString,
		name: isString,
		marks: isArrayOf(isObjectOf<ContestMark>({text: isString, className: isString, title: isString})),
	})),
});

/** ホームの「次のコンテスト」の表を読む。 */
export async function loadLatestContests(
	cacheMinutes: number,
	{site, state, parse, now, locale}: {
		site: HttpClient;
		state: KeyValueStore;
		parse: (html: string) => readonly LatestContest[];
		now: number;
		locale: Locale;
	},
): Promise<readonly LatestContest[]> {
	const cache = readStored<Cache | null>(state, CACHE_KEY, isCache, null);
	if (cache?.locale === locale && now - cache.fetchedAt < cacheMinutes * MINUTE_MS) return cache.contests;

	const response = await site.send({url: HOME_URL});
	if (response.status !== 200) throw new Error(`Failed to load ${HOME_URL}`);
	const contests = parse(response.text);
	// 表の形が変わって読めなかった結果は記憶しない
	if (contests.length > 0) state.set(CACHE_KEY, {fetchedAt: now, locale, contests});
	return contests;
}
