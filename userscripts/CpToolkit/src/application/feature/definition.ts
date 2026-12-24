import type {Logger} from "@cp-tools/shared";
import type {RouteId} from "@catalog/judges";
import type {Locale, MessageKey, Translate} from "@catalog/messages";
import type {TestCase} from "@domain/execution/result";
import type {JudgeDefinition, SubmissionTarget} from "@domain/page/route";
import {normalizeOptions, type OptionSet, type OptionValues} from "@domain/settings/option";
import type {DefaultEnabled} from "@domain/settings/settings";
import type {ContestTask} from "@application/contest/task-list";
import type {LocalRunnerClient} from "@application/execution/local-runner";
import type {RunnerCatalogService} from "@application/execution/runner-catalog";
import type {CodeEditorLocator} from "@application/ports/code-editor";
import type {JudgeSite, LanguagePicker, SampleBlockRef} from "@application/ports/judge-site";
import type {KeyValueStore} from "@application/ports/key-value-store";
import type {PageBridge} from "@application/ports/page-bridge";
import type {PagePhase} from "@application/ports/page-lifecycle";
import type {RatingGraph} from "@application/ports/rating-graph";
import type {
	Clipboard,
	HttpClient,
	Notifier,
	ScriptLoader,
	StatementConverter,
	Ticker,
} from "@application/ports/services";
import type {SubmissionForm} from "@application/ports/submission-form";
import type {ShortcutActions} from "@application/shortcuts/shortcut-actions";
import type {PastePipeline} from "@application/source/paste-pipeline";
import type {ResultSource} from "@application/submission/result-source";
import type {SiteNoticeSource} from "@application/submission/site-notice";

export type Disposer = () => void;

/** 機能が受け取るサービス。使われるまで生成しないものを含む。 */
export type FeatureServices = {
	readonly translate: Translate;
	/** 表示の言語。ページから取った名前を記憶するときに区別する。 */
	readonly locale: () => Locale;
	readonly isOnRoute: (route: RouteId) => boolean;
	/** 表示中のサイト。対象サイト以外では null。 */
	readonly judge: JudgeDefinition | null;
	/** 原因を調べるための記録。利用者への案内には使わない。 */
	readonly logger: Logger;
	/** 機能が記憶する値。設定画面には表示しない。 */
	readonly state: KeyValueStore;
	readonly clipboard: Clipboard;
	readonly notifier: Notifier;
	/** 背景のタブでも遅れない時計。 */
	readonly ticker: Ticker;
	/** 別のサイトとの通信。 */
	readonly http: HttpClient;
	/** 表示中のサイトとの通信。 */
	readonly site: HttpClient;
	readonly scripts: ScriptLoader;
	readonly page: PageBridge;
	readonly editors: CodeEditorLocator;
	/** 貼り付けたコードの加工。順番が結果に影響するので、editor.onPaste を直接使わない。 */
	readonly paste: PastePipeline;
	readonly localRunner: LocalRunnerClient;
	readonly runners: RunnerCatalogService;
	readonly statementConverter: StatementConverter;
	readonly ratingGraph: RatingGraph;
	/** EasyTest が対応するサイトなら、そのサイトの操作を返す。 */
	readonly judgeSite: () => Promise<JudgeSite | null>;
	/** 提出欄の操作。同じ提出欄なら同じものを返す。 */
	readonly submissionForm: (target: SubmissionTarget) => Promise<SubmissionForm>;
	/** 提出結果を確かめられるサイトなら、その読み方を返す。 */
	readonly resultSource: () => ResultSource | null;
	/** 判定の通知をもともと出すサイトなら、その読み方を返す。 */
	readonly siteNotice: () => SiteNoticeSource | null;
	/** 機能が持つ操作と、割り当てたショートカットキー。 */
	readonly shortcuts: ShortcutActions;
	/** 表示中の問題の入出力例。読めなければ空。Codeforces でも Easy Test+ の画面は作らない。 */
	readonly samples: () => Promise<readonly TestCase[]>;
	/** 画面の入出力例を、画面が変わるたびに知らせる。AOJ と Library Checker だけ。 */
	readonly watchSampleBlocks: (listener: (blocks: readonly SampleBlockRef[]) => void) => Disposer;
	/** AtCoder 以外の言語の選択欄を、画面や選択が変わるたびに知らせる。 */
	readonly watchLanguagePicker: (listener: (picker: LanguagePicker) => void) => Disposer;
	/** 表示中のコンテストの問題の一覧（順番どおり）。対応していないページや、取得できなければ null。 */
	readonly contestTasks: () => Promise<readonly ContestTask[] | null>;
	readonly openSettings: (target?: "easy-test") => void;
	/** いま保存されている設定。起動した後の変更を、再読み込みせずに使う機能だけが読む。 */
	readonly storedOptions: (featureId: string) => unknown;
};

export type FeatureContext<S extends OptionSet> = FeatureServices & {
	readonly options: OptionValues<S>;
};

type FeatureMetadata<S extends OptionSet<MessageKey>> = {
	readonly id: string;
	readonly title: MessageKey;
	readonly description: MessageKey;
	readonly category: MessageKey;
	readonly defaultEnabled: DefaultEnabled;
	readonly routes: readonly RouteId[];
	readonly phase: PagePhase;
	readonly options: S;
	/** 起動した後の変更も storedOptions から読むので、再読み込みを案内しない項目。 */
	readonly liveOptions?: readonly (keyof S & string)[];
	/** 起動より早く、DOM の構築の直後に呼ぶ。最初の描画に間に合わせたい読み込みに使い、DOM は変えない。 */
	readonly preload?: (() => void) | undefined;
};

/** 後始末を返す機能は、再読み込みなしで ON/OFF と設定変更を反映できる。 */
type LiveFeatureDefinition<S extends OptionSet<MessageKey>> = FeatureMetadata<S> & {
	readonly live: true;
	start(context: FeatureContext<S>): Disposer | Promise<Disposer>;
};

type ReloadFeatureDefinition<S extends OptionSet<MessageKey>> = FeatureMetadata<S> & {
	readonly live?: false;
	start(context: FeatureContext<S>): void | Promise<void>;
};

export type FeatureDefinition<S extends OptionSet<MessageKey>> = LiveFeatureDefinition<S> | ReloadFeatureDefinition<S>;

export type Feature = FeatureMetadata<OptionSet<MessageKey>> & {
	readonly live: boolean;
	readonly liveOptions: readonly string[];
	run(storedOptions: unknown, services: FeatureServices): Promise<Disposer | undefined>;
};

export function defineFeature<S extends OptionSet<MessageKey>>(definition: FeatureDefinition<S>): Feature {
	return {
		id: definition.id,
		title: definition.title,
		description: definition.description,
		category: definition.category,
		defaultEnabled: definition.defaultEnabled,
		routes: definition.routes,
		phase: definition.phase,
		options: definition.options,
		liveOptions: definition.liveOptions ?? [],
		preload: definition.preload,
		live: definition.live === true,
		async run(storedOptions, services) {
			const options = normalizeOptions(definition.options, storedOptions);
			// スプレッドではサービスの遅延生成が失われるので、プロトタイプとして渡す
			const context = Object.assign(Object.create(services) as FeatureServices, {options});
			return (await definition.start(context)) ?? undefined;
		},
	};
}
