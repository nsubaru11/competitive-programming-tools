import type {RunnerKind} from "@catalog/tables";
import {type Builtin, type Endpoint, type RunnerTarget, targetKey} from "@domain/execution/runner-order";
import {labelDistance} from "@domain/execution/language";
import {
	type JudgeLanguage,
	judgeResult,
	type RunOptions,
	type RunResult,
	type TestCase
} from "@domain/execution/result";
import {RunnerFailures, runnerKindOf} from "./runner-failures";

/** 続けて送っても直らず、待ち時間や相手の負荷が増える失敗。回数の制限と、通信の時間切れ。 */
const NO_RETRY = /(?:HTTP|returned) 429|timed out/i;

/** 実行環境の表記の末尾にある `[AtCoder]` などの部分。言語の表記と比べるときは除く。 */
const ENVIRONMENT_SUFFIX = /\s*\[[^\]]*\]$/;

export interface CodeRunner {
	readonly id: string;
	readonly label: string;
	readonly kind: RunnerKind;
	/**
	 * 同じ種類の実行環境の中での順位。小さいほど先に並べる。
	 * 実行環境の側が順番を決めているときに付け、表記の近さより優先する。
	 */
	readonly preference?: number;

	run(sourceCode: string, input: string, options: RunOptions): Promise<RunResult>;

	/** このソースが使うライブラリを持たないなら false。省くと、どのソースも実行できる。 */
	supports?(sourceCode: string): boolean;

	/** ソースを送らずに実行環境だけを準備する。 */
	preload?(): Promise<unknown>;

	/** 実行に備えて、先にコンパイルする。 */
	prepare?(sourceCode: string): Promise<unknown>;
}

export interface RunnerProvider {
	/** 候補を調べるのに通信が要る実行環境。ほかに使えるものがあれば、後回しにする。 */
	readonly deferred?: RunnerKind;
	/** 指定した言語を実行できる環境を返す。取得できなければ空にする。 */
	runnersFor(language: JudgeLanguage): Promise<readonly CodeRunner[]>;
}

type EndpointFactory = (target: Endpoint, language: JudgeLanguage) => Promise<CodeRunner | null>;

/** 実行環境の候補を集め、優先順に並べて実行する。 */
export class RunnerCatalogService {
	private readonly providers: () => readonly RunnerProvider[];
	private readonly order: readonly Builtin[];
	private readonly maxRetry: number;
	private readonly createEndpoint: EndpointFactory | undefined;
	private readonly defaults: (family: string | null) => readonly RunnerTarget[];
	/** 内部エラーになった実行先。自動選択では後ろに回す。 */
	private readonly failures: RunnerFailures;

	constructor(
		providers: () => readonly RunnerProvider[],
		order: readonly Builtin[],
		maxRetry: number,
		createEndpoint?: EndpointFactory,
		defaults: (family: string | null) => readonly RunnerTarget[] = () => order,
		failures = new RunnerFailures(),
	) {
		this.providers = providers;
		this.order = order;
		this.maxRetry = maxRetry;
		this.createEndpoint = createEndpoint;
		this.defaults = defaults;
		this.failures = failures;
	}

	/** 言語ごとの設定が無いときの優先順。 */
	defaultOrder({family}: JudgeLanguage): readonly RunnerTarget[] {
		return this.defaults(family);
	}

	/** 内部エラーの記録を消し、元の優先順に戻す。実行環境を指定すると、その実行先の記録だけを消す。 */
	recover(runnerId?: string): void {
		if (runnerId === undefined) this.failures.clear();
		else this.failures.delete(runnerKindOf(runnerId));
	}

	/** 内部エラーになった記録が残っているか。 */
	hasFailed(runnerId: string): boolean {
		return this.failures.has(runnerKindOf(runnerId));
	}

	/** 優先順にある実行先を、種類ごとに1つずつ並べる。同じ実行先の別バージョンより、次の実行先を先に試す。 */
	automatic(candidates: readonly CodeRunner[], priority: readonly RunnerTarget[]): CodeRunner[] {
		return priority
			.flatMap(target => candidates.find(runner => runner.kind === targetKey(target)) ?? [])
			.toSorted((a, b) => Number(this.failures.has(a.kind)) - Number(this.failures.has(b.kind)));
	}

	async candidates(language: JudgeLanguage, priority: readonly RunnerTarget[] = [], includeDeferred = true): Promise<readonly CodeRunner[]> {
		const keys = priority.map(targetKey);
		const order: RunnerKind[] = [...new Set([...keys, ...this.order])];
		const providers = this.providers();
		const collect = async (loading: readonly Promise<readonly CodeRunner[]>[]): Promise<CodeRunner[]> =>
			(await Promise.allSettled(loading)).flatMap(result => result.status === "fulfilled" ? result.value : []);
		const endpoints = priority.flatMap(target => typeof target === "string" || !this.createEndpoint ? []
			: [this.createEndpoint(target, language).then(runner => runner ? [runner] : [])]);
		const candidates = await collect([
			...providers.filter(provider => includeDeferred || !provider.deferred).map(provider => provider.runnersFor(language)),
			...endpoints,
		]);
		if (!includeDeferred && !candidates.some(runner => keys.includes(runner.kind))) {
			candidates.push(...await collect(providers
				.filter(provider => provider.deferred && keys.includes(provider.deferred))
				.map(provider => provider.runnersFor(language))));
		}
		const ranked = candidates.map((runner) => ({
				runner,
				rank: order.indexOf(runner.kind),
				distance: labelDistance(runner.label.replace(ENVIRONMENT_SUFFIX, ""), language.label),
			}));
		return ranked
			.toSorted((a, b) => {
				return a.rank - b.rank || (a.runner.preference ?? 0) - (b.runner.preference ?? 0) || a.distance - b.distance;
			})
			.map(({runner}) => runner);
	}

	/** 手動指定と、言語別の優先順で選ばれた候補を受け取る。内部エラーなら、動くまで残りの候補を1回ずつ試す。 */
	async test(
		candidates: readonly CodeRunner[],
		firstRunnerId: string,
		sourceCode: string,
		testCase: TestCase,
		options: RunOptions,
	): Promise<RunResult> {
		const start = candidates.findIndex(({id}) => id === firstRunnerId);
		const untried = start < 0 ? [] : [...candidates.slice(start), ...candidates.slice(0, start)];
		// 実行先が1つしかなければ、同じ先で上限の回数まで試す
		const single = untried.length === 1 ? untried[0] : undefined;
		const attempts = single ? this.maxRetry : untried.length;
		const errors: string[] = [];
		let result: RunResult = {status: "IE", input: testCase.input};
		for (let retry = 0; retry < attempts; retry++) {
			// 失敗の記録がある実行先は、ほかを試した後にする
			const runner = single ?? untried.splice(Math.max(untried.findIndex(item => !this.failures.has(item.kind)), 0), 1)[0]!;
			try {
				result = await runner.run(sourceCode, testCase.input, options);
			} catch (error) {
				result = {status: "IE", input: testCase.input, error: String(error)};
			}
			result = {...result, runnerLabel: runner.label, switched: runner.id !== firstRunnerId};
			if (result.status !== "IE") {
				this.failures.delete(runner.kind);
				return judgeResult(result, testCase.output, options);
			}
			this.failures.add(runner.kind);
			errors.push(`${runner.label}: ${result.error ?? "IE"}`);
			if (single && result.error && NO_RETRY.test(result.error)) break;
		}
		return !single && errors.length > 0 ? {...result, error: errors.join("\n")} : result;
	}
}
