import type {HttpClient} from "@application/ports/services";
import type {SiteNoticeSource} from "@application/submission/site-notice";
import {CodeforcesNoticeSource} from "./codeforces";
import {YukicoderNoticeSource} from "./yukicoder";

/** 判定の通知をもともと出すサイトなら、その読み方を返す。site は表示中のサイトとの通信。 */
export function createSiteNoticeSource(judgeId: string | undefined, site: HttpClient): SiteNoticeSource | null {
	switch (judgeId) {
		case "codeforces":
			return new CodeforcesNoticeSource(site);
		case "yukicoder":
			return new YukicoderNoticeSource(site);
		default:
			return null;
	}
}
