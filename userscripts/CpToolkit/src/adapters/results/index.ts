import type {JudgeDefinition} from "@domain/page/route";
import type {KeyValueStore} from "@application/ports/key-value-store";
import type {HttpClient, Ticker} from "@application/ports/services";
import type {ResultSource} from "@application/submission/result-source";
import {AojResultSource} from "./aoj";
import {AtCoderResultSource} from "./atcoder";
import {CodeforcesResultSource} from "./codeforces";
import {LibraryCheckerResultSource} from "./library-checker";
import {YukicoderResultSource} from "./yukicoder";

type Dependencies = {
	/** 表示中のサイトとの通信。 */
	readonly site: HttpClient;
	/** 別のサイトとの通信。 */
	readonly http: HttpClient;
	readonly state: KeyValueStore;
	readonly ticker: () => Ticker;
	/** AtCoder の提出一覧を表示しているか。 */
	readonly onAtCoderSubmissionList: () => boolean;
};

/** 提出結果を確かめられるサイトなら、その読み方を返す。paiza は結果の画面を確かめられていないので、対応しない。 */
export function createResultSource(judge: JudgeDefinition | null, dependencies: Dependencies): ResultSource | null {
	const {site, http, state, ticker, onAtCoderSubmissionList} = dependencies;
	const target = judge?.submission;
	switch (judge?.id) {
		case "atcoder":
			return new AtCoderResultSource(site, onAtCoderSubmissionList);
		case "codeforces":
			return new CodeforcesResultSource(site, state);
		case "yukicoder":
			return target ? new YukicoderResultSource(site, state, target) : null;
		case "aoj":
			return new AojResultSource(site, state);
		case "libraryChecker":
			return target ? new LibraryCheckerResultSource(http, ticker(), target) : null;
		default:
			return null;
	}
}
