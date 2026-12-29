import {Logger} from "@cp-tools/shared";
import {updateCatalog} from "@catalog/tables";
import {matchPage} from "@domain/page/route";
import {readToastSettings, TOAST_SETTINGS_ID} from "@domain/settings/toast-place";
import {FeatureRuntime} from "@application/feature/runtime";
import {importLegacySettings} from "@application/settings/legacy-import";
import {SettingsService} from "@application/settings/settings-service";
import {UpdateChecker, type DevelopmentBuild} from "@application/update/update-checker";
import {consoleHandler} from "@adapters/console-logger";
import {DocumentLifecycle} from "@adapters/page/document-lifecycle";
import {LocalStorageLegacyInbox} from "@adapters/page/local-storage-legacy-inbox";
import {GmKeyValueStore} from "@adapters/userscript/gm-key-value-store";
import {GmScriptHost} from "@adapters/userscript/gm-script-host";
import {GmHttpClient} from "@adapters/userscript/gm-services";
import {createSettingsPanel, type SettingsPanel} from "@features/settings-panel/index";
import {addNavigationEntry} from "@features/settings-panel/navigation-entry";
import {notifyUpdate} from "@features/settings-panel/update-notice";
import {installPageButtonStyle} from "@ui/button/page-button";
import {configureToasts} from "@ui/toast/toast";
import {createServices, judges} from "./container";
import {features} from "./registry";

// 開発版が読み込む本体の URL と時刻をビルド時に埋め込む。
declare const CP_TOOLKIT_DEVELOPMENT_BUILD: DevelopmentBuild | null;

/** 保存した値がほかのタブに伝わるまでの余裕。 */
const STORAGE_SETTLE_MS = 1000;

/** 起動の手順。設定を読んで今のページに合う機能を始め、設定画面の入口と更新の確認を用意する。 */
export function bootstrap(): void {
	const host = new GmScriptHost();
	// 移行前のスクリプトは、この印を見て二重に動かないようにする
	document.documentElement.dataset.cpToolkit = host.version;

	// 利用者の console には、異常だけを出す
	const logger = new Logger([consoleHandler(host.name, CP_TOOLKIT_DEVELOPMENT_BUILD ? "debug" : "warn")]);
	const lifecycle = new DocumentLifecycle();
	const store = new GmKeyValueStore();
	const updates = new UpdateChecker({
		host,
		http: new GmHttpClient(),
		state: store,
		allowedHosts: updateCatalog.connect,
		intervalHours: updateCatalog.checkIntervalHours,
		settle: () => new Promise(resolve => setTimeout(resolve, STORAGE_SETTLE_MS)),
		developmentBuild: CP_TOOLKIT_DEVELOPMENT_BUILD,
	});
	const settings = new SettingsService(store);
	importLegacySettings(new LocalStorageLegacyInbox(), settings);
	const page = matchPage(judges, location.href);
	const siteSettings = settings.forSite(page?.judge.id ?? null);
	let panel: SettingsPanel | null = null;
	const services = createServices(page, siteSettings, logger, target => panel?.open(target));
	configureToasts({
		region: host.name,
		menuSelector: page?.judge.menuSelector ?? "",
		close: () => services.translate("settings.close"),
		settings: () => readToastSettings(siteSettings.storedOptions(TOAST_SETTINGS_ID)),
	});

	const runtime = new FeatureRuntime({
		features,
		page,
		lifecycle,
		settings: siteSettings,
		services,
		logger,
	});
	runtime.start();

	const {translate} = services;
	panel = createSettingsPanel({features, settings, runners: services.runners, sites: judges, currentSite: page?.judge.id ?? null, runtime, translate, updates});
	// ページの言語は DOM の構築後に確定するので、それを待ってから文言を決める
	void lifecycle.reach("ready").then(() => {
		host.registerCommand(translate("settings.open"), () => panel?.open());
		if (page) {
			if (!services.isOnRoute("atcoder:home") && !services.isOnRoute("atcoder:contests")) installPageButtonStyle();
			addNavigationEntry(page.judge.navigationLists, host.name, () => panel?.open());
		}
		// 新しいバージョンは、バージョンごとに1回だけ知らせる。設定画面にはいつでも表示する
		void updates.check(Date.now()).then(status => {
			if (updates.claimNotification()) notifyUpdate(host.name, status, translate);
		});
	});
}
