import type {JudgeLanguage} from "@domain/execution/result";
import {FALLBACK, isActive, type RunnerTarget, targetKey} from "@domain/execution/runner-order";
import {isRecordOf, isString} from "@domain/validation/guards";
import {type KeyValueStore, readStored} from "@application/ports/key-value-store";
import type {CodeRunner, RunnerCatalogService} from "./runner-catalog";

const RUNNER_SELECTION_KEY = "easy-test:runner-selection";
/** サイトを分けずに保存していた頃の指定のうち、どのサイトでも引き継げるもの。外部へ送る指定は選び直してもらう。 */
const PORTABLE_SELECTION = /^(local|atcoder|browser):/;

export type EnvironmentState = {
	readonly explicit: string | undefined;
	readonly automatic: CodeRunner | undefined;
	readonly skipped: boolean;
	readonly remaining: (runner: CodeRunner) => number;
};

/** 選んだ実行環境を表示する側。 */
export interface EnvironmentView {
	show(candidates: readonly CodeRunner[], selected: string | undefined, state: EnvironmentState): void;
}

export type RunnerSelectionSettings = {
	/** 利用者が設定した言語の優先順。設定していなければ undefined。 */
	readonly priority?: (language: JudgeLanguage) => readonly RunnerTarget[] | undefined;
	/** 手動の指定を分けて保存する単位。言語の識別子はサイトどうしで重なるので、サイトの識別子を渡す。 */
	readonly site?: string;
	readonly external?: () => boolean;
	readonly retry?: () => boolean;
	readonly source?: () => string;
	/** 連携サーバーの URL。変わったら候補を取り直す。 */
	readonly linkedServer?: () => string | null;
};

/** サイトで選んだ言語に合わせて、実行環境の候補と、その中から選ぶものを決める。 */
export class RunnerSelection {
	private readonly language: () => JudgeLanguage | null;
	private readonly runners: RunnerCatalogService;
	private readonly state: KeyValueStore;
	private readonly settings: RunnerSelectionSettings;
	private current: readonly CodeRunner[] = [];
	private refreshing: Promise<void> = Promise.resolve();
	/** 候補を読み込んだときの言語と設定。 */
	private requested: string | undefined;
	private loaded = false;
	private generation = 0;

	constructor(
		language: () => JudgeLanguage | null,
		runners: RunnerCatalogService,
		state: KeyValueStore,
		settings: RunnerSelectionSettings = {},
	) {
		this.language = language;
		this.runners = runners;
		this.state = state;
		this.settings = settings;
	}

	get candidates(): readonly CodeRunner[] {
		return this.settings.external?.() === false ? this.current.filter(runner => this.allowed(runner.kind)) : this.current;
	}

	get external(): boolean {
		return this.settings.external?.() !== false;
	}

	get retry(): boolean {
		return this.settings.retry?.() !== false;
	}

	/** 手動で指定した実行環境。候補の読み込みの前後で値が変わらないよう、保存した値と設定だけから決める。 */
	get explicit(): string | undefined {
		const language = this.language();
		if (!language) return undefined;
		const selections = this.selections();
		const legacy = selections[language.id];
		const saved = selections[this.key(language)] ?? (legacy && PORTABLE_SELECTION.test(legacy) ? legacy : undefined);
		// 追加した URL を優先順から外したら、その指定は使わない
		if (saved?.startsWith("url:") && !this.order(language).some(target => targetKey(target) === saved)) return undefined;
		if (saved && !this.allowed(saved.split(":")[0]! === "atcoder" ? "judge" : saved.split(":")[0]!)) return undefined;
		return saved;
	}

	get automatic(): CodeRunner | undefined {
		return this.supported(this.settings.source?.() ?? "")[0];
	}

	get stale(): boolean {
		return this.requested !== this.signature();
	}

	supported(source: string, all = this.ordered()): readonly CodeRunner[] {
		const supported = all.filter(runner => runner.supports?.(source) !== false);
		return supported.length ? supported : all;
	}

	/** 事前コンパイルする実行環境。選んでいるのが連携サーバーのときだけで、ほかは undefined。 */
	local(): CodeRunner | undefined {
		const selected = this.explicit ?? this.automatic?.id;
		return this.current.find(runner => runner.kind === "local" && runner.id === selected);
	}

	/** 候補が更新し終わるのを待つ。 */
	settled(): Promise<void> {
		return this.refreshing;
	}

	/** 言語と設定が同じなら、読み込み中のリクエストか、取得済みの候補を使う。失敗の記録は時間で消えるので、選び直す。 */
	ready(view: EnvironmentView): Promise<void> {
		if (this.requested !== this.signature()) return this.refresh(view);
		return this.refreshing.then(() => {
			if (this.loaded) this.select(view);
		});
	}

	refresh(view: EnvironmentView, includeWandbox = false): Promise<void> {
		const language = this.language();
		this.loaded = false;
		this.requested = this.signature();
		const generation = ++this.generation;
		this.refreshing = this.load(language, view, generation, includeWandbox);
		return this.refreshing;
	}

	/** フォーカスが戻ったときの接続確認では、テストを待たせず、実行中の選択も変えない。 */
	async recheck(view: EnvironmentView, busy: () => boolean): Promise<void> {
		const language = this.language();
		if (!language || !this.loaded || this.requested !== this.signature() || this.explicit || busy()) return;
		const generation = ++this.generation;
		const candidates = await this.runners.candidates(language, this.order(language), false);
		if (generation !== this.generation || this.language()?.id !== language.id || this.explicit || busy()) return;
		const expanded = this.current.filter(item => item.kind === "wandbox" && !item.resolve);
		this.current = expanded.length && this.external
			? [...candidates.filter(item => item.kind !== "wandbox"), ...expanded] : candidates;
		this.completeList(view, generation);
		this.select(view);
	}

	select(view: EnvironmentView): void {
		const remaining = this.runners.failureDelays();
		const all = this.ordered(remaining);
		const automatic = this.supported(this.settings.source?.() ?? "", all)[0];
		const explicit = this.explicit;
		const selected = explicit ?? automatic?.id;
		view.show(this.candidates, selected, {explicit, automatic, skipped: all[0]?.id !== automatic?.id, remaining});
		const runner = this.current.find(candidate => candidate.id === selected);
		void runner?.preload?.().catch(() => undefined);
	}

	/** 選んだ実行環境を、いまの言語に対して記憶する。 */
	remember(runnerId: string): void {
		const language = this.language();
		if (!language) return;
		const next = {...this.selections()};
		delete next[language.id];
		if (runnerId) next[this.key(language)] = runnerId;
		else delete next[this.key(language)];
		this.state.set(RUNNER_SELECTION_KEY, next);
	}

	guard(): () => boolean {
		const initial = this.requested;
		return () => initial !== this.signature();
	}

	private allowed(kind: string): boolean {
		return this.settings.external?.() !== false || FALLBACK.some(item => item === kind);
	}

	/** 手動選択には全候補を残し、自動選択とその再試行だけを言語別設定で絞る。 */
	private ordered(remaining = this.runners.failureDelays()): readonly CodeRunner[] {
		const language = this.language();
		return language ? this.runners.automatic(this.current, this.order(language), remaining) : [];
	}

	private key({id}: JudgeLanguage): string {
		return `${this.settings.site ?? ""}:${id}`;
	}

	private order(language: JudgeLanguage): readonly RunnerTarget[] {
		return (this.settings.priority?.(language) ?? this.runners.defaultOrder(language))
			.filter(target => isActive(target) && this.allowed(targetKey(target)));
	}

	private completeList(view: EnvironmentView, generation: number): void {
		for (const candidate of this.current) {
			void candidate.backgroundList?.then(items => {
				if (generation !== this.generation || this.requested !== this.signature()) return;
				this.current = this.current.flatMap(item => item === candidate ? items : [item]);
				this.select(view);
			});
		}
	}

	private signature(): string | undefined {
		const language = this.language();
		return language ? JSON.stringify([language.id, this.order(language), this.settings.linkedServer?.(), this.settings.external?.(), this.retry]) : undefined;
	}

	private selections(): Readonly<Record<string, string>> {
		return readStored(this.state, RUNNER_SELECTION_KEY, isRecordOf(isString), {});
	}

	private async load(language: JudgeLanguage | null, view: EnvironmentView, generation: number, includeWandbox: boolean): Promise<void> {
		const deferred = this.allowed("wandbox") && (includeWandbox || this.explicit?.startsWith("wandbox:") === true);
		const candidates = language ? await this.runners.candidates(language, this.order(language), deferred, this.explicit) : [];
		if (generation !== this.generation || this.language()?.id !== language?.id) return;
		this.current = candidates;
		this.loaded = true;
		this.completeList(view, generation);
		this.select(view);
	}
}
