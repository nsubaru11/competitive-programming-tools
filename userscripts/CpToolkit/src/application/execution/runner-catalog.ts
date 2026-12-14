import {publicRunners, type RunnerKind} from "@catalog/tables";
import {type Endpoint, type RunnerTarget, targetKey} from "@domain/execution/runner-order";
import {labelDistance} from "@domain/execution/language";
import {
	type JudgeLanguage,
	judgeResult,
	type RunOptions,
	type RunResult,
	type TestCase
} from "@domain/execution/result";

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

	/** ソースを送らずに実行環境だけを準備する。 */
	preload?(): Promise<unknown>;

	/** 実行に備えて、先にコンパイルする。 */
	prepare?(sourceCode: string): Promise<unknown>;
}

export interface RunnerProvider {
	readonly deferred?: RunnerKind;
	/** 指定した言語を実行できる環境を返す。取得できなければ空にする。 */
	runnersFor(language: JudgeLanguage): Promise<readonly CodeRunner[]>;
}

type EndpointFactory = (target: Endpoint, language: JudgeLanguage) => CodeRunner;

/** 実行環境の候補を集め、優先順に並べて実行する。 */
export class RunnerCatalogService {
	private readonly createEndpoint: EndpointFactory | undefined;
	private readonly providers: () => readonly RunnerProvider[];
	private readonly order: readonly RunnerKind[];
	private readonly maxRetry: number;
	private readonly external: readonly RunnerKind[];

	constructor(
		providers: () => readonly RunnerProvider[],
		order: readonly RunnerKind[],
		maxRetry: number,
		external: readonly RunnerKind[] = [],
		createEndpoint?: EndpointFactory,
	) {
		this.createEndpoint = createEndpoint;
		this.providers = providers;
		this.order = order;
		this.maxRetry = maxRetry;
		this.external = external;
	}

	/** 同じ実行先の別バージョンを再試行する前に、次の実行先を試す。 */
	automatic(candidates: readonly CodeRunner[], priority?: readonly RunnerTarget[]): CodeRunner[] {
		const keys = priority?.map(targetKey) ?? this.order.filter(kind => !this.external.includes(kind));
		return keys.flatMap(kind => candidates.find(runner => runner.kind === kind) ?? []);
	}

	async candidates(language: JudgeLanguage, priority: readonly RunnerTarget[] = [], includeDeferred = true): Promise<readonly CodeRunner[]> {
		const keys = priority.map(targetKey);
		const order = [...new Set([...keys, ...this.order])];
		const providers = this.providers().filter(provider => includeDeferred || !provider.deferred || keys.includes(provider.deferred));
		const results = await Promise.allSettled(providers.map((provider) => provider.runnersFor(language)));
		const candidates = results.flatMap(result => result.status === "fulfilled" ? result.value : []);
		if (this.createEndpoint) {
			for (const target of [...priority, ...publicRunners(language.family ?? "")]) {
				if (typeof target === "string" || candidates.some(item => item.kind === targetKey(target))) continue;
				candidates.push(this.createEndpoint(target, language));
				if (!order.includes(targetKey(target))) order.push(targetKey(target));
			}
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

	/** 手動指定か、言語別の優先順で選ばれた候補だけを受け取る。 */
	async test(
		candidates: readonly CodeRunner[],
		firstRunnerId: string,
		sourceCode: string,
		testCase: TestCase,
		options: RunOptions,
		allowed: readonly RunnerKind[] = [],
	): Promise<RunResult> {
		const start = candidates.findIndex(({id}) => id === firstRunnerId);
		const runners = start < 0 ? [] : [...candidates.slice(start), ...candidates.slice(0, start)]
			.filter(({id, kind}) => id === firstRunnerId || allowed.includes(kind) || (!this.external.includes(kind) && !kind.startsWith("url:")));
		let result: RunResult = {status: "IE", input: testCase.input};
		for (let retry = 0; retry < Math.max(this.maxRetry, runners.length); retry++) {
			const runner = runners[retry % runners.length];
			if (!runner) break;
			try {
				result = await runner.run(sourceCode, testCase.input, options);
			} catch (error) {
				result = {status: "IE", input: testCase.input, error: String(error)};
			}
			result = {...result, runnerLabel: runner.label, switched: runner.id !== firstRunnerId};
			if (result.status !== "IE") return judgeResult(result, testCase.output, options);
		}
		return result;
	}
}
