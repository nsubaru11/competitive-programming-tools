import type {RunOptions, RunResult, TestCase} from "@domain/execution/result";
import type {CodeRunner, RunnerCatalogService} from "./runner-catalog";
import {SampleBatch} from "./sample-batch";
import type {RunnerSelection} from "./runner-selection";

export interface TestSessionListener {
	/** 実行を始めたとき、と、実行中の件数が 0 になったときに呼ぶ。 */
	onBusyChange(): void;

	/** 提出の予定ができる、または無くなったときに呼ぶ。 */
	onSubmitChange(): void;
}

/** 実行の件数と、テスト後に提出する予定を管理する。 */
export class TestSession {
	private readonly runners: RunnerCatalogService;
	private readonly selection: RunnerSelection;
	private readonly listener: TestSessionListener;
	/** テスト後に提出する予定。中止したら別の予定と区別できるよう、実行ごとに作る。 */
	private pendingSubmit: object | null = null;
	private count = 0;
	private active = 0;
	private readonly groups = new Map<string, {batch: SampleBatch; changed: () => boolean; candidates: readonly CodeRunner[]; firstId: string; pending: number}>();

	stop(id: string): void {
		this.groups.get(id)?.batch.stop();
	}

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
		}, id ? group.batch : undefined).finally(() => {
			if (--current.pending === 0 && id) this.groups.delete(id);
			if (--this.active === 0) this.listener.onBusyChange();
		});
	}

	cancelSubmit(): void {
		this.setPendingSubmit(null);
	}

	/**
	 * 全問正解なら提出する。提出の予定があれば何もしない。ショートカットの連打で二重に提出しないようにする。
	 * `runSamples` には、予定を取り消す関数を渡す。
	 */
	async testAndSubmit(runSamples: (cancel: () => void) => Promise<boolean>, submit: () => void): Promise<void> {
		if (this.pendingSubmit) return;
		const pending = {};
		const cancel = (): void => {
			if (this.pendingSubmit === pending) this.setPendingSubmit(null);
		};
		this.setPendingSubmit(pending);
		try {
			const passed = await runSamples(cancel);
			if (passed && this.pendingSubmit === pending) submit();
		} finally {
			cancel();
		}
	}

	private setPendingSubmit(pending: object | null): void {
		this.pendingSubmit = pending;
		this.listener.onSubmitChange();
	}
}
