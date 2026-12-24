import {AppError, errorMessage} from "@cp-tools/shared";
import {KINDS} from "../domain/contest";
import type {UserRecords} from "../domain/record";
import {selectRecords} from "../domain/series";
import {DISCONNECTED} from "../load-user";
import {contestName, dateOf, monthOf} from "./format";

/** 終わってからこの時間（秒）が過ぎるまでは、提出が AtCoder Problems にまだ反映されていないことがある。 */
const REFLECTION = 24 * 60 * 60;

export const INVALID_USER = "AtCoder の ID は、英数字と _ で入れてください。";
export const NO_MATCH = "条件に合う記録がありません。";

function summaryOf({user, records}: UserRecords): string {
	if (records.length === 0) return `${user} さんの記録は見つかりませんでした。ID を確かめてください。`;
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

/** 読めなかった原因と、利用者が次にすること。 */
function explain(error: unknown): {readonly cause: string; readonly next: string} {
	if (!(error instanceof AppError && error.retryable)) return {cause: "記録を読めませんでした。", next: "ページを再読み込みしても続くときは、GitHub の Issue で知らせてください。"};
	if (error.code === DISCONNECTED) return {cause: "AtCoder Problems に接続できませんでした。", next: "ネットワークを確かめて、もう一度お試しください。"};
	return {cause: "AtCoder Problems が混み合っているか、障害が起きています。", next: "時間を置いて、もう一度お試しください。"};
}

/** 読めなかったとき。hasRecords は、前に保存した記録を表示しているか。 */
export function failureText(error: unknown, hasRecords: boolean): string {
	const {cause, next} = explain(error);
	return `${cause}${hasRecords ? "保存してある記録を表示しています。" : ""}${next}（${errorMessage(error)}）`;
}
