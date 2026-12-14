import type {RunnerTarget} from "@domain/execution/runner-order";
import type {JudgeLanguage} from "@domain/execution/result";
import {isRecordOf, isString} from "@domain/validation/guards";
import {type KeyValueStore, readStored} from "@application/ports/key-value-store";
import type {CodeRunner, RunnerCatalogService} from "./runner-catalog";

const RUNNER_SELECTION_KEY = "easy-test:runner-selection";

/** 選んだ実行環境を表示する側。 */
export interface EnvironmentView {
	show(candidates: readonly CodeRunner[], selected: string | undefined): void;
}

/** サイトで選んだ言語に合わせて、実行環境の候補と、その中から選ぶものを決める。 */
export class RunnerSelection {
	private readonly language: () => JudgeLanguage | null;
	private readonly runners: RunnerCatalogService;
	private readonly state: KeyValueStore;
	private current: readonly CodeRunner[] = [];
	get explicit(): string | undefined {
		const language = this.language();
		if (!language) return undefined;
		const saved = this.selections()[language.id];
		if (saved?.startsWith("url:") && !this.current.some(runner => runner.id === saved)) return undefined;
		return saved;
	}
	private refreshing: Promise<void> = Promise.resolve();
	private languageId: string | undefined;
	private loaded = false;
	private readonly priority: (language: JudgeLanguage) => readonly RunnerTarget[] | undefined;
	private generation = 0;

	constructor(
		language: () => JudgeLanguage | null,
		runners: RunnerCatalogService,
		state: KeyValueStore,
		priority: (language: JudgeLanguage) => readonly RunnerTarget[] | undefined = () => undefined,
	) {
		this.priority = priority;
		this.language = language;
		this.runners = runners;
		this.state = state;
	}

	get candidates(): readonly CodeRunner[] {
		return this.current;
	}

	/** 手動選択には全候補を残し、自動選択とその再試行だけを言語別設定で絞る。 */
	get automaticCandidates(): readonly CodeRunner[] {
		const language = this.language();
		return language ? this.runners.automatic(this.current, this.priority(language)) : [];
	}

	get automatic(): CodeRunner | undefined {
		return this.automaticCandidates[0];
	}

	/** Local Runner の実行環境。使えないときは undefined。 */
	local(): CodeRunner | undefined {
		return this.current.find(runner => runner.kind === "local");
	}

	/** 候補が更新し終わるのを待つ。 */
	settled(): Promise<void> {
		return this.refreshing;
	}

	/** 同じ言語なら、読み込み中の要求か、取得済みの候補を使う。 */
	ready(view: EnvironmentView): Promise<void> {
		if (this.languageId !== this.language()?.id) return this.refresh(view);
		return this.refreshing;
	}

	refresh(view: EnvironmentView, includeWandbox = false): Promise<void> {
		const language = this.language();
		this.loaded = false;
		this.languageId = language?.id;
		const generation = ++this.generation;
		this.refreshing = this.load(language, view, generation, includeWandbox);
		return this.refreshing;
	}

	/** フォーカスが戻ったときの接続確認では、テストを待たせず、実行中の選択も変えない。 */
	async recheck(view: EnvironmentView, busy: () => boolean): Promise<void> {
		const language = this.language();
		if (!language || !this.loaded || this.languageId !== language.id || this.explicit || busy()) return;
		const generation = ++this.generation;
		const candidates = await this.runners.candidates(language, this.priority(language), false);
		if (generation !== this.generation || this.language()?.id !== language.id || this.explicit || busy()) return;
		this.current = [...candidates, ...this.current.filter(runner => runner.kind === "wandbox" && !candidates.some(item => item.kind === "wandbox"))];
		this.select(view);
	}

	select(view: EnvironmentView): void {
		const selected = this.explicit ?? this.automatic?.id;
		view.show(this.current, selected);
		const runner = this.current.find(candidate => candidate.id === selected);
		void runner?.preload?.().catch(() => undefined);
	}

	/** 選んだ実行環境を、いまの言語に対して記憶する。 */
	remember(runnerId: string): void {
		const language = this.language();
		if (!language) return;
		const next = {...this.selections()};
		if (runnerId) next[language.id] = runnerId;
		else delete next[language.id];
		this.state.set(RUNNER_SELECTION_KEY, next);
	}

	private selections(): Readonly<Record<string, string>> {
		return readStored(this.state, RUNNER_SELECTION_KEY, isRecordOf(isString), {});
	}

	private async load(language: JudgeLanguage | null, view: EnvironmentView, generation: number, includeWandbox: boolean): Promise<void> {
		const deferred = includeWandbox || this.explicit?.startsWith("wandbox:") === true;
		const candidates = language ? await this.runners.candidates(language, this.priority(language), deferred) : [];
		if (generation !== this.generation || this.language()?.id !== language?.id) return;
		this.current = candidates;
		this.loaded = true;
		this.select(view);
	}
}
