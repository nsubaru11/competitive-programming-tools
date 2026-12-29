import type {Logger} from "@cp-tools/shared";
import type {Settings} from "../settings/settings";
import {colorizeWarning} from "../utils/color";
import type {FetchFunction} from "./release";
import {findNewerRelease} from "./update";

// サーバーの起動時の更新の確認。

/** 起動時に配布元で見つけた、より新しいバージョン。無いか、確かめていなければ null。 */
let availableVersion: string | null = null;

/** {@link checkForUpdate} が見つけた、より新しいバージョン。 */
export function latestVersion(): string | null {
	return availableVersion;
}

/** サーバーの起動時に、配布元へ問い合わせるか。コマンドが自動で起動したときと、オフラインの設定では問い合わせない。 */
export function shouldCheckForUpdate({offline, update}: Pick<Settings, "offline" | "update">, autoStart: boolean): boolean {
	return !autoStart && !offline && update.check;
}

/**
 * 配布元に新しいバージョンがあれば記録に出す。起動を待たせないよう、呼び出し側は結果を待たずに裏で動かす。
 * 通信できないときは、利用に支障が無いので debug にだけ残す。
 */
export async function checkForUpdate(
	repository: string,
	currentVersion: string,
	logger: Pick<Logger, "info" | "debug">,
	fetchImpl?: FetchFunction,
): Promise<void> {
	try {
		const release = await findNewerRelease(repository, currentVersion, fetchImpl);
		if (release === null) return;
		availableVersion = release.version;
		logger.info(colorizeWarning(`Local Runner ${release.version} is available (running: ${currentVersion}). Run lr update to install it.`));
	} catch (error) {
		// オフラインのときなど。次の起動でまた確かめる
		logger.debug("Could not check for updates", error);
	}
}
