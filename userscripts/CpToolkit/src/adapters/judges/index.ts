import type {TestCase} from "@domain/execution/result";
import type {JudgeSite, SampleBlockRef} from "@application/ports/judge-site";
import type {PageBridge} from "@application/ports/page-bridge";
import type {HttpClient} from "@application/ports/services";
import {watchDomChanges} from "@adapters/page/dom-changes";
import {AojSite, aojSampleBlocks} from "./aoj";
import {AtCoderSite} from "./atcoder";
import {codeforcesSampleBlocks, CodeforcesMobileSite, CodeforcesSite, readCodeforcesSamples} from "./codeforces";
import {libraryCheckerSampleBlocks, LibraryCheckerSite} from "./library-checker";
import {YukicoderSite, yukicoderSampleBlocks} from "./yukicoder";

const CODEFORCES_MOBILE_HOST = /^m[1-3]\.codeforces\.com$/;

/** 表示中のサイトの操作を作る。対応していないサイトでは null。 */
export async function createJudgeSite(
	judgeId: string | undefined,
	bridge: PageBridge,
	site: HttpClient,
	http: HttpClient,
): Promise<JudgeSite | null> {
	switch (judgeId) {
		case "aoj":
			return new AojSite(http);
		case "libraryChecker":
			return new LibraryCheckerSite();
		case "atcoder":
			return new AtCoderSite(bridge, site);
		case "yukicoder":
			return new YukicoderSite(bridge);
		case "codeforces":
			if (CODEFORCES_MOBILE_HOST.test(location.host)) return CodeforcesMobileSite.create(bridge);
			return new CodeforcesSite(bridge);
		default:
			return null;
	}
}

/**
 * 表示中の問題の入出力例。Codeforces はサイトの操作を作ると提出欄に入力欄を足すので、ページから直接読む。
 * AtCoder の提出ページのように問題文が無いページでは、サイトの操作に任せる。
 */
export async function readPageSamples(
	judgeId: string | undefined,
	judgeSite: () => Promise<JudgeSite | null>,
): Promise<readonly TestCase[]> {
	if (judgeId === "codeforces") {
		return readCodeforcesSamples(document, CODEFORCES_MOBILE_HOST.test(location.host));
	}
	const site = await judgeSite();
	return site ? await site.samples() : [];
}

const SAMPLE_BLOCKS: Readonly<Record<string, () => SampleBlockRef[]>> = {
	aoj: aojSampleBlocks,
	libraryChecker: libraryCheckerSampleBlocks,
	yukicoder: yukicoderSampleBlocks,
	codeforces: codeforcesSampleBlocks,
};

/**
 * 画面の入出力例を知らせる。読み込み直さずに問題を移るサイトなので、画面が変わるたびに呼ぶ。
 * 対象は AOJ、Library Checker、yukicoder、Codeforces で、ほかのサイトでは何もしない。
 */
export function watchSampleBlocks(
	judgeId: string | undefined,
	listener: (blocks: readonly SampleBlockRef[]) => void,
): () => void {
	const read = judgeId === undefined ? undefined : SAMPLE_BLOCKS[judgeId];
	if (!read) return () => {};
	const stop = watchDomChanges(() => listener(read()));
	listener(read());
	return stop;
}
