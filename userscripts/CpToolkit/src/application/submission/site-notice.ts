import type {SubmissionResult} from "./result-source";

/** サイトがもともと出す判定の通知を、置き換えるための読み方。 */
export interface SiteNoticeSource {
	/**
	 * 判定の通知が出たら隠して、その内容を found に渡す。読み取れない通知は、そのまま残す。
	 * 見張るのをやめて、隠した通知を戻す関数を返す。
	 */
	watch(found: (result: Promise<SubmissionResult>) => void): () => void;
}
