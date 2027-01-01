import {errorMessage} from "@cp-tools/shared";
import {explainProblemsFailure, NO_SUBMISSIONS} from "@cp-tools/shared/site";
import {KINDS} from "../domain/contest";
import type {UserRecords} from "../domain/record";
import {selectRecords} from "../domain/series";
import {contestName, dateOf, monthOf} from "./format";

/** 終わってからこの時間（秒）が過ぎるまでは、提出が AtCoder Problems にまだ反映されていないことがある。 */
const REFLECTION = 24 * 60 * 60;

export const NO_MATCH = "条件に合う記録がありません。";
export const HAS_MATCH = "条件に合う記録があります。";

function summaryOf({user, records}: UserRecords): string {
	if (records.length === 0) return `${user} さんの記録は見つかりませんでした。`;
	const solved = records.filter(({solves}) => solves.length > 0);
	const [first, last] = [solved[0], solved.at(-1)];
	if (!first || !last) return `${user} さんが解いた記録は見つかりませんでした。ID を変えた直後は、AtCoder Problems に反映されるまで時間がかかります。`;
	const counts = KINDS
		.map(kind => ({kind, count: selectRecords(solved, {kind, ratedOnly: false, recent: null}).length}))
		.filter(({count}) => count > 0)
		.map(({kind, count}) => `${kind} ${count}回`);
	// 狭い画面で日付の途中で折り返さないように、期間は前のほうに書く
	return `${user} さん（${dateOf(first.start)}〜${dateOf(last.start)}）：${counts.join("、")}`;
}

/** 記録がまだ無いユーザーを読み始めたとき。 */
export function startText(user: string): string {
	return `${user} さんの記録を読んでいます…`;
}

/** 保存してある記録を表示して、新しい回を読み始めたとき。 */
export function checkText(data: UserRecords): string {
	return `${summaryOf(data)} 新しい回を確かめています…`;
}

/** どの時刻の提出まで読んだか。 */
export function readingText(until: number): string {
	return `${monthOf(until)}の提出まで読みました…`;
}

/** 読み終えたとき。終わったばかりで1問も解いていない回は、反映を待っている可能性があると伝える。 */
export function resultText(data: UserRecords): string {
	const waiting = data.records.filter(({solves, end}) => solves.length === 0 && end > data.fetchedAt - REFLECTION);
	return summaryOf(data) + (waiting.length > 0 ? ` ${waiting.map(contestName).join("、")} の提出は、まだ反映されていない可能性があります。` : "");
}

/** 提出が1件も無かったとき。成績があれば、ID は合っている。 */
export function notFoundText(data: UserRecords): string {
	return data.records.length > 0 ? summaryOf(data) : NO_SUBMISSIONS;
}

/** 読めなかったとき。 */
export function failureText(error: unknown): string {
	const {cause, next} = explainProblemsFailure(error);
	return `${cause}${next}（${errorMessage(error)}）`;
}
