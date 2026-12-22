// yukicoder の判定の通知(Noty の枠。問題名、提出の番号、判定の順に並ぶ)を読み取る。
// 実行時間とメモリは、提出の詳細のページを1回だけ読んで足す。

import type {HttpClient} from "@application/ports/services";
import type {SubmissionResult} from "@application/submission/result-source";
import type {SiteNotice, SiteNoticeSource} from "@application/submission/site-notice";
import {watchNotices, withFallback} from "./observe";

const SUBMISSION_LINK = 'a[href^="/submissions/"]';

/** 提出の詳細の表で、見出しが label の行の値。 */
function cellOf(page: Document, label: string): string {
	for (const row of page.querySelectorAll<HTMLTableRowElement>("#content table tr")) {
		if (row.cells[0]?.textContent?.trim() === label) return row.cells[1]?.textContent?.trim() ?? "";
	}
	return "";
}

/** yukicoder が画面に出す判定の通知。通知のリンクから提出のページを読み、問題名や時間を足す。 */
export class YukicoderNoticeSource implements SiteNoticeSource {
	private readonly http: HttpClient;

	constructor(http: HttpClient) {
		this.http = http;
	}

	watch(found: (notice: SiteNotice) => void, replaces: () => boolean): () => void {
		return watchNotices(".noty_bar", notice => {
			const body = notice.querySelector(".noty_body");
			const href = body?.querySelector(SUBMISSION_LINK)?.getAttribute("href");
			// 提出の判定のほかに、お知らせや質問の回答も同じ枠で出る
			if (!body || !href) return null;
			const [name = "", ...rest] = [...body.childNodes].filter(node => node.nodeName !== "BR").map(node => node.textContent?.trim() ?? "");
			const verdict = rest.at(-1);
			if (!verdict) return null;
			const url = new URL(href, location.origin).href;
			return withFallback(this.read(url, verdict), {verdict, title: name, metrics: [], url});
		}, found, replaces);
	}

	private async read(url: string, verdict: string): Promise<SubmissionResult | null> {
		const response = await this.http.send({url});
		if (response.status !== 200) return null;
		const page = new DOMParser().parseFromString(response.text, "text/html");
		const title = cellOf(page, "問題");
		if (!title) return null;
		const time = cellOf(page, "実行時間").split("/")[0]?.trim() ?? "";
		// AC でない提出は、実行時間の欄が「-」になる
		return {verdict, title, metrics: [time, cellOf(page, "実行使用メモリ")].filter(value => value && value !== "-"), url};
	}
}
