import type {SubmissionResult} from "./result-source";

/**
 * サイトの通知から読み取った判定。summary は通知の文だけから作った内容で、すぐに使える。
 * detail は提出の記録を読んで問題名や時間を足した内容で、読めないか時間がかかりすぎるときは summary と同じになる。
 */
export type SiteNotice = {
	readonly summary: SubmissionResult;
	readonly detail: Promise<SubmissionResult>;
};

/** サイトがもともと出す判定の通知を、置き換えるための読み方。 */
export interface SiteNoticeSource {
	/**
	 * 判定の通知が出たら、その内容を found に渡し、replaces が真ならサイトの通知を隠す。読み取れない通知は、そのまま残す。
	 * 見張るのをやめて、隠した通知を戻す関数を返す。
	 */
	watch(found: (notice: SiteNotice) => void, replaces: () => boolean): () => void;
}
