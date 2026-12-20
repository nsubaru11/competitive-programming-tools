import {usesAcl} from "@domain/execution/cpp-libraries";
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
import {AclProbe} from "./acl-probe";
import {cannotRetry, RunnerQueue, SampleBatch} from "./sample-batch";
import {RunnerFailures} from "./runner-failures";

/** 実行環境の表記の末尾にある `[AtCoder]` などの部分。言語の表記と比べるときは除く。 */
const ENVIRONMENT_SUFFIX = /\s*\[[^\]]*\]$/;

/** すぐに使える候補と、後から取得した候補を同じ基準で並べる。 */
function rankRunners(items: readonly CodeRunner[], language: JudgeLanguage, order: readonly RunnerKind[]): CodeRunner[] {
	return items.map(runner => ({
		runner,
		rank: order.indexOf(runner.kind),
		distance: labelDistance(runner.label.replace(ENVIRONMENT_SUFFIX, ""), language.label),
	})).toSorted((a, b) => a.rank - b.rank || (a.runner.preference ?? 0) - (b.runner.preference ?? 0) || a.distance - b.distance)
		.map(item => item.runner);
}

/** 失敗を記録する単位。サーバーは種類ごとにまとめ、ブラウザ内の処理系は言語ごとに分ける。 */
const failureKey = ({kind, id}: CodeRunner): string => kind === "browser" ? id : kind;

export interface CodeRunner {
	readonly id: string;
	readonly label: string;
	readonly kind: RunnerKind;
	/**
	 * 同じ種類の実行環境の中での順位。小さいほど先に並べる。
	 * 実行環境の側が順番を決めているときに付け、表記の近さより優先する。
	 */
	readonly preference?: number;
	/** コンパイルエラーかどうかを応答から推し量る。その結果は、ほかのサンプルに使い回さない。 */
	readonly guessesCompileError?: boolean;
	readonly backgroundList?: Promise<readonly CodeRunner[]>;
	readonly resolve?: () => Promise<CodeRunner | undefined>;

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
	readonly background?: RunnerKind;
	readonly address?: string | null;

	compatible?(language: JudgeLanguage, source: string): boolean;

	/** 指定した言語を実行できる環境を返す。取得できなければ空にする。 */
	runnersFor(language: JudgeLanguage): Promise<readonly CodeRunner[]>;
}

type EndpointFactory = (target: Endpoint, language: JudgeLanguage) => Promise<CodeRunner | null>;

/** 実行環境の候補を集め、優先順に並べて実行する。 */
export class RunnerCatalogService {
	private readonly queue = new RunnerQueue();
	private readonly providers: () => readonly RunnerProvider[];
	private readonly order: readonly Builtin[];
	private readonly maxRetry: number;
	private readonly createEndpoint: EndpointFactory | undefined;
	private readonly defaults: (family: string | null) => readonly RunnerTarget[];
	/** 内部エラーになった実行先。自動選択では後ろに回す。 */
	private readonly failures: RunnerFailures;
	/** サーバーの構成で決まる ACL の対応を、確認用のコードで調べた結果。 */
	readonly acl: AclProbe;

	constructor(
		providers: () => readonly RunnerProvider[],
		order: readonly Builtin[],
		maxRetry: number,
		createEndpoint?: EndpointFactory,
		defaults: (family: string | null) => readonly RunnerTarget[] = () => order,
		failures = new RunnerFailures(),
		acl = new AclProbe(),
	) {
		this.providers = providers;
		this.order = order;
		this.maxRetry = maxRetry;
		this.createEndpoint = createEndpoint;
		this.defaults = defaults;
		this.failures = failures;
		this.acl = acl;
	}

	/** 言語ごとの設定が無いときの優先順。 */
	defaultOrder({family}: JudgeLanguage): readonly RunnerTarget[] {
		return this.defaults(family);
	}

	/** 利用者の操作で list だけを送り、言語に合う処理系を表示する。 */
	async checkEndpoint(target: Endpoint, family: string): Promise<string | undefined> {
		if (target.api !== "local") return;
		return (await this.createEndpoint?.(target, {id: family, label: family, family}))?.label;
	}

	/** 内部エラーの記録を消し、元の優先順に戻す。 */
	recover(): void {
		this.failures.clear();
	}

	/** 優先順にある実行先を、種類ごとに1つずつ並べる。同じ実行先の別バージョンより、次の実行先を先に試す。 */
	automatic(candidates: readonly CodeRunner[], priority: readonly RunnerTarget[], remaining = this.failureDelays()): CodeRunner[] {
		return priority
			.flatMap(target => candidates.find(runner => runner.kind === targetKey(target)) ?? [])
			.toSorted((a, b) => Number(remaining(a) > 0) - Number(remaining(b) > 0));
	}

	failureDelays(): (runner: CodeRunner) => number {
		const delays = this.failures.snapshot();
		return runner => delays.get(failureKey(runner)) ?? 0;
	}

	async candidates(language: JudgeLanguage, priority: readonly RunnerTarget[] = [], includeDeferred = true, manual?: string): Promise<readonly CodeRunner[]> {
		const keys = priority.map(targetKey);
		const order: RunnerKind[] = [...new Set([...keys, ...this.order])];
		const providers = this.providers();
		const collect = async (loading: readonly Promise<readonly CodeRunner[]>[]): Promise<CodeRunner[]> =>
			(await Promise.allSettled(loading)).flatMap(result => result.status === "fulfilled" ? result.value : []);
		const candidates = await collect(providers.filter(provider => !provider.deferred && !provider.background)
			.map(provider => provider.runnersFor(language)));
		const rank = (kind: RunnerKind) => keys.includes(kind) ? keys.indexOf(kind) : Infinity;
		const pending: Promise<void>[] = [];
		const schedule = (kind: RunnerKind, label: string, load: () => Promise<readonly CodeRunner[]>, force: boolean, supports = (_source: string) => true) => {
			if (!force && candidates.some(item => rank(item.kind) < rank(kind))) {
				if (!keys.includes(kind) && kind !== "local") return;
				const ranked = async () => rankRunners(await load(), language, order);
				const backgroundList = kind === "local" ? ranked().catch(() => []) : undefined;
				let loading: Promise<readonly CodeRunner[]> | undefined = backgroundList;
				const resolve = async () => (await (loading ??= ranked().catch(error => {
					loading = undefined;
					throw error;
				})))[0];
				candidates.push({
					kind, id: kind, label, supports, resolve, ...(backgroundList && {backgroundList}), run: async (source, input, options) => {
						const runner = await resolve();
						if (!runner) throw new Error("No matching compiler");
						return runner.run(source, input, options);
					}
				});
				return;
			}
			pending.push(load().then(items => { candidates.push(...items); }));
		};
		for (const provider of providers) {
			if (provider.background && provider.address !== null) {
				schedule(provider.background, language.label + (provider.address ? ` [${provider.address}]` : ""), () => provider.runnersFor(language),
					includeDeferred || !!manual?.startsWith("local:"));
			}
		}
		for (const target of priority) {
			const create = this.createEndpoint;
			if (typeof target === "string" || !create) continue;
			const kind = targetKey(target);
			schedule(kind, language.label + " [" + target.url + "]", async () => {
				const runner = await create(target, language);
				return runner ? [runner] : [];
			}, includeDeferred || manual === kind || target.api !== "local");
		}
		await Promise.allSettled(pending);
		for (const provider of providers) {
			if (!provider.deferred || (!includeDeferred && !keys.includes(provider.deferred))) continue;
			schedule(provider.deferred, language.label + " [Wandbox]", () => provider.runnersFor(language), includeDeferred,
				source => provider.compatible?.(language, source) !== false);
		}
		await Promise.allSettled(pending);
		return rankRunners(candidates, language, order);
	}

	/** 手動指定の実行環境1つか、自動選択の候補を受け取る。候補が複数なら、内部エラーで次を1回ずつ試す。 */
	async test(
		candidates: readonly CodeRunner[],
		firstRunnerId: string,
		sourceCode: string,
		testCase: TestCase,
		options: RunOptions,
		batch = new SampleBatch(),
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
			const runner = single ?? untried.shift()!;
			if (options.cancelled?.()) return {status: "CANCEL", input: testCase.input};
			let label = runner.label;
			try {
				const loading = runner.resolve?.();
				const actual = loading ? await batch.waitForRunner(loading) : runner;
				if (batch.isStopped) return {status: "CANCEL", input: testCase.input};
				if (!actual) throw new Error("No compatible compiler");
				if (options.cancelled?.()) return {status: "CANCEL", input: testCase.input};
				label = actual.label;
				result = await batch.run(this.queue, actual, sourceCode, testCase.input, options, !single);
			} catch (error) {
				result = {status: "IE", input: testCase.input, error: String(error)};
			}
			this.acl.observe(runner.kind, sourceCode, result);
			const missingAcl = result.status === "CE" && this.acl.support(runner.kind) === "unsupported"
				&& usesAcl(sourceCode);
			result = {...result, runnerLabel: label, switched: runner.id !== firstRunnerId, ...(missingAcl && {aclUnsupported: true})};
			if (options.cancelled?.()) return {status: "CANCEL", input: testCase.input};
			if (result.status === "CANCEL") return result;
			if (result.status !== "IE") {
				this.failures.delete(failureKey(runner));
				return judgeResult(result, testCase.output, options);
			}
			this.failures.add(failureKey(runner));
			errors.push(`${runner.label}: ${result.error ?? "IE"}`);
			if (single && cannotRetry(result.error)) break;
		}
		return !single && errors.length > 0 ? {...result, error: errors.join("\n")} : result;
	}
}
