import type {FeatureSettings, Settings, SiteFeatureSettings} from "./settings";

/** Easy Test+ のキーを使わない設定。旧版の設定の取り込みでも使う。 */
export const EASY_TEST_KEYS_OFF = {testAndSubmit: "", testAll: "", toggleEasyTest: ""} as const;

const ALL_SITES = ["atcoder", "codeforces", "yukicoder", "aoj", "libraryChecker", "paiza"] as const;

/**
 * 版 2 (Toolkit 3.5.0) で、AtCoder のほかでも動いた機能と、そのサイト。ほかの機能は AtCoder だけで動いた。
 * 版 3 への移行の記録なので、後から機能やサイトを増やしても書き換えない。
 */
const VERSION_2_SITES: Readonly<Record<string, readonly string[]>> = {
	"easy-test": ["atcoder", "codeforces", "yukicoder"],
	"keyboard-shortcuts": ALL_SITES,
	"local-runner": ALL_SITES,
	"source-comments": ALL_SITES,
	"submission-helper": ALL_SITES,
	"paiza-language": ["paiza"],
};

/**
 * Toolkit 3.0 への移行。
 * Easy Test+ のキーはショートカットキーの機能へ移したので、Easy Test+ のショートカットを OFF にしていた人はキーを使わないままにする。
 */
export function migrateToVersion2(settings: Settings): Settings {
	const easyTest = settings.features["easy-test"];
	if (!easyTest) return settings;
	const {keyboardShortcuts, ...easyTestOptions} = easyTest.options ?? {};
	const features: Record<string, FeatureSettings> = {...settings.features, "easy-test": {...easyTest, options: easyTestOptions}};
	if (keyboardShortcuts === false) {
		const shortcuts = settings.features["keyboard-shortcuts"];
		features["keyboard-shortcuts"] = {...shortcuts, options: {...EASY_TEST_KEYS_OFF, ...shortcuts?.options}};
	}
	return {...settings, features};
}

/**
 * Toolkit 3.6 への移行。サイトごとに分ける前の ON/OFF を、その機能が動いたサイトの値に写して消す。
 * 残すと、後から機能を広げたサイトでも、利用者が選んでいない ON/OFF が効いてしまう。サイトで選び直した値はそのまま。
 */
export function migrateToVersion3(settings: Settings): Settings {
	const features = Object.entries(settings.features).map(([id, feature]): [string, FeatureSettings] => {
		const {enabled, ...rest} = feature;
		if (enabled === undefined) return [id, feature];
		const sites: Record<string, SiteFeatureSettings> = {...rest.sites};
		for (const site of VERSION_2_SITES[id] ?? ["atcoder"]) {
			sites[site] = {...sites[site], enabled: sites[site]?.enabled ?? enabled};
		}
		return [id, {...rest, sites}];
	});
	return {...settings, features: Object.fromEntries(features)};
}
