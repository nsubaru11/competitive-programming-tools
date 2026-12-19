import type {RunOptions, RunResult, TestCase} from "@domain/execution/result";
import type {CodeRunner, RunnerCatalogService} from "./runner-catalog";
import {SampleBatch} from "./sample-batch";
import type {RunnerSelection} from "./runner-selection";

export interface TestSessionListener {
	/** 実行を始めたとき、と、実行中の件数が 0 になったときに呼ぶ。 */
	onBusyChange(): void;

	/** 中止できるテストや提出の予定ができる、または無くなったときに呼ぶ。 */
	onPendingChange(): void;
}

/** 実行の件数と、中止できる全サンプル実行、テスト後に提出する予定を管理する。 */
export class TestSession {
	private readonly runners: RunnerCatalogService;
	private readonly selection: RunnerSelection;
	private readonly listener: TestSessionListener;
	/** テスト後に提出する予定。中止したら別の予定と区別できるよう、実行ごとに作る。 */
	private pendingSubmit: SampleBatch | null = null;
	/** 提出しない全サンプル実行。 */
	private readonly testRuns = new Set<SampleBatch>();
	private count = 0;
	private active = 0;
	private readonly groups = new Map<string, {batch: SampleBatch; changed: () => boolean; candidates: readonly CodeRunner[]; firstId: string; pending: number}>();

	constructor(runners: RunnerCatalogService, selection: RunnerSelection, listener: TestSessionListener) {
		this.runners = runners;
		this.selection = selection;
		this.listener = listener;
	}

	get busy(): boolean {
		return this.active > 0;
	}

	get submitPending(): boolean {
		return this.pendingSubmit !== null;
	}

	get testPending(): boolean {
		return this.testRuns.size > 0;
	}

	stop(id: string): void {
		this.groups.get(id)?.batch.stop();
	}

	/** これから始める実行の番号を返す。 */
	nextNumber(): number {
		return ++this.count;
	}

	start(
		testCase: TestCase,
		code: string,
		runnerId: string,
		allowableError: number | undefined,
		extra: RunOptions,
	): Promise<RunResult> {
		this.active++;
		this.listener.onBusyChange();
		const options: RunOptions = {
			trim: true,
			split: true,
			...(allowableError === undefined ? {} : {allowableError}),
			...extra,
		};
		const id = options.runGroupId;
		let group = id ? this.groups.get(id) : undefined;
		if (!group) {
			const manual = this.selection.explicit;
			const available = manual ? this.selection.candidates.filter(item => item.id === runnerId) : this.selection.supported(code);
			const firstId = available.some(item => item.id === runnerId) ? runnerId : available[0]?.id ?? runnerId;
			const candidates = this.selection.retry ? available : available.filter(item => item.id === firstId);
			group = {batch: new SampleBatch(), changed: this.selection.guard(), candidates, firstId, pending: 0};
			if (id) this.groups.set(id, group);
		}
		const current = group;
		current.pending++;
		return this.runners.test(group.candidates, group.firstId, code, testCase, {
			...options, onStop: listener => current.batch.onStop(listener), cancelled: () => current.batch.isStopped || current.changed() || !!extra.cancelled?.(),
		}, group.batch).finally(() => {
			if (--current.pending === 0 && id) this.groups.delete(id);
			if (--this.active === 0) this.listener.onBusyChange();
		});
	}

	/** 提出しない全サンプル実行を始める。`runSamples` には、この実行の中止を知らせる組を渡す。 */
	async testAll(runSamples: (batch: SampleBatch) => Promise<unknown>): Promise<void> {
		const run = new SampleBatch();
		this.testRuns.add(run);
		this.listener.onPendingChange();
		try {
			await runSamples(run);
		} finally {
			if (this.testRuns.delete(run)) this.listener.onPendingChange();
		}
	}

	/** ショートカットで重ねて始めた分も、まとめて中止する。 */
	cancelTests(): void {
		for (const run of this.testRuns) run.stop();
		this.testRuns.clear();
		this.listener.onPendingChange();
	}

	/** 提出の予定と、そのためのテストを中止する。 */
	cancelSubmit(): void {
		this.pendingSubmit?.stop();
		this.setPendingSubmit(null);
	}

	/**
	 * 全問正解なら提出する。提出の予定があれば何もしない。ショートカットの連打で二重に提出しないようにする。
	 * `runSamples` には、中止を知らせる組と、テストは続けたまま予定だけを取り消す関数を渡す。
	 */
	async testAndSubmit(runSamples: (batch: SampleBatch, withdraw: () => void) => Promise<boolean>, submit: () => void): Promise<void> {
		if (this.pendingSubmit) return;
		const pending = new SampleBatch();
		const withdraw = (): void => {
			if (this.pendingSubmit === pending) this.setPendingSubmit(null);
		};
		this.setPendingSubmit(pending);
		try {
			const passed = await runSamples(pending, withdraw);
			if (passed && this.pendingSubmit === pending) submit();
		} finally {
			withdraw();
		}
	}

	private setPendingSubmit(pending: SampleBatch | null): void {
		this.pendingSubmit = pending;
		this.listener.onPendingChange();
	}
}
