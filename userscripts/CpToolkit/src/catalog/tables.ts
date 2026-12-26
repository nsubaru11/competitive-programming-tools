import contestLinksData from "@data/contest-links.yaml";
import contestsData from "@data/contests.yaml";
import languagesData from "@data/languages.yaml";
import librariesData from "@data/libraries.yaml";
import ratingData from "@data/rating.yaml";
import runnersData from "@data/runners.yaml";
import statementData from "@data/statement.yaml";
import tessokuData from "@data/tessoku.yaml";
import updateData from "@data/update.yaml";
import type {ContestCatalog} from "@domain/contest/category";
import type {LanguageCatalog} from "@domain/execution/language";
import type {Builtin} from "@domain/execution/runner-order";
import type {RatingScale} from "@domain/rating/scale";

export type {RunnerKey as RunnerKind} from "@domain/execution/runner-order";

/** ページの文脈へ読み込む外部のファイル。 */
export type ExternalResource = {
	readonly url: string;
	readonly integrity: string;
};

/** 登録なしで使える公開サーバー。言語の family ごとに、処理系とコンパイラの指定を持つ。 */
export type PublicServer = {
	readonly api: "judge0" | "godbolt";
	readonly url: string;
	readonly options: Readonly<Record<string, string | undefined>>;
	readonly compilers: Readonly<Record<string, string | undefined>>;
	/** 選択欄に出す言語の版。compilers と同じ family を持つ。 */
	readonly names: Readonly<Record<string, string | undefined>>;
};

/** ブラウザ内で実行する言語の、版と処理系の名前。 */
export type BrowserLanguage = {readonly name: string; readonly engine: string};

export type RunnerCatalog = {
	readonly order: readonly Builtin[];
	/** 言語の family ごとの既定の優先順。default はほかの言語に使う。 */
	readonly defaults: {readonly default: readonly Builtin[]; readonly [family: string]: readonly Builtin[] | undefined};
	readonly siteDefaults: Readonly<Record<string, Readonly<Record<string, readonly Builtin[]>>>>;
	readonly maxRetry: number;
	readonly servers: readonly PublicServer[];
	readonly paiza: {
		readonly apiBase: string;
		readonly languages: readonly {readonly family: string; readonly language: string; readonly label: string}[];
	};
	readonly wandbox: {
		readonly families: readonly string[];
		readonly listUrl: string;
		readonly compileUrl: string;
		readonly cacheHours: number;
		readonly cppStandard: string;
		readonly aclBaseUrl: string;
	};
	readonly pyodide: {readonly name: string; readonly baseUrl: string; readonly integrity: string};
	readonly browser: {
		readonly javascript: BrowserLanguage;
		readonly typescript: BrowserLanguage & {readonly url: string; readonly integrity: string};
		readonly ruby: BrowserLanguage & {
			readonly scriptUrl: string;
			readonly scriptIntegrity: string;
			readonly wasmUrl: string;
			readonly wasmIntegrity: string;
		};
	};
};

export type StatementCatalog = {
	readonly targetHeadings: readonly string[];
	readonly sampleHeadings: readonly string[];
	readonly toolHeadings: readonly string[];
	readonly timeLimitKeywords: readonly string[];
	readonly memoryLimitKeywords: readonly string[];
	readonly commonTimeLimit: number;
	readonly commonMemoryLimit: number;
	readonly skipTags: readonly string[];
};

export type ContestLink = {
	readonly title: string;
	readonly subtitle?: string;
	readonly label?: string;
	readonly labelClass?: string;
	readonly description: string;
	readonly href: string;
};

/** 更新の確認の間隔と、通信してよい配布元。 */
export type UpdateCatalog = {
	readonly checkIntervalHours: number;
	readonly connect: readonly string[];
};

export const languageCatalog: LanguageCatalog = languagesData;
export const updateCatalog: UpdateCatalog = updateData;
export const runnerCatalog: RunnerCatalog = runnersData;

/** 言語ごとの設定が無いときの順。サイトの順があればそれを、無ければ共通の順を使う。 */
export function defaultRunnerOrder(family: string | null, site?: string | null): readonly Builtin[] {
	const {defaults, siteDefaults} = runnerCatalog;
	const overrides = site && Object.hasOwn(siteDefaults, site) ? siteDefaults[site] : undefined;
	const own = (table: typeof overrides | typeof defaults) =>
		family !== null && table && Object.hasOwn(table, family) ? table[family] : undefined;
	return own(overrides) ?? own(defaults) ?? defaults.default;
}

export const statementCatalog: StatementCatalog = statementData;
export const contestCatalog: ContestCatalog = contestsData;
export const ratingScale: RatingScale = ratingData;
export const contestLinks: readonly (readonly ContestLink[])[] = contestLinksData.lists;
export const tessokuDifficulties: Readonly<Record<string, number>> = tessokuData.difficulties;

export const libraries: {
	readonly katexScript: ExternalResource;
	readonly katexAutoRender: ExternalResource;
	readonly katexStylesheet: ExternalResource;
	readonly prettify: ExternalResource;
	readonly prettifyStylesheet: ExternalResource;
} = librariesData;
