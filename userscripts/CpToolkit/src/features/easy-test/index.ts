import type {MessageKey} from "@catalog/messages";
import {parseAllowableError, type RunOptions, type RunResult, type TestCase} from "@domain/execution/result";
import {aclSupport, runnerPolicy} from "@domain/execution/runner-order";
import {option} from "@domain/settings/option";
import {featureToastPlaceOption} from "@domain/settings/toast-place";
import type {CodeRunner} from "@application/execution/runner-catalog";
import {type EnvironmentState, type EnvironmentView, RunnerSelection} from "@application/execution/runner-selection";
import type {SampleBatch} from "@application/execution/sample-batch";
import {TestSession} from "@application/execution/test-session";
import {defineFeature, type FeatureContext} from "@application/feature/definition";
import type {JudgeSite, SampleCase} from "@application/ports/judge-site";
import {SHORTCUT_ACTIONS} from "@application/shortcuts/shortcut-actions";
import pageButtonCss from "@ui/button/page-button.css" with {type: "text"};
import {createDock, type Dock, type DockTab} from "@ui/dock/dock";
import {h, injectStyle} from "@ui/element";
import gearCss from "@ui/icon/gear.css" with {type: "text"};
import {showActionWarning} from "@ui/toast/toast";
import css from "./easy-test.css" with {type: "text"};
import {environmentOption, replaceEnvironments} from "./environment";
import resultRowCss from "./result-row.css" with {type: "text"};
import {SavedCodes} from "./saved-code";
import {SiteButtons} from "./site-buttons";
import {createResultRow, createResultView, createSettingsButton, createTestPanel, type ResultRow, type TestPanel, toneOf} from "./views";

const PRECOMPILE_DELAY_MS = 180;

const featureOptions = {
	runnerOrder: option.text("{}", "easyTest.order"),
	external: option.boolean(true, "easyTest.externalEnabled"),
	retry: option.boolean(true, "easyTest.retry"),
	precompile: option.boolean(true, "easyTest.precompile"),
	savedCodeLimit: option.number(10, "easyTest.savedCodeLimit", {min: 0, integer: true}),
	allowableError: option.text("1e-6", "easyTest.allowableError", {
		validate: value => parseAllowableError(value) !== null,
		invalidMessage: "easyTest.invalidAllowableError",
	}),
	notification: featureToastPlaceOption,
};

type Context = FeatureContext<typeof featureOptions>;
/** 実行を始めたときの入力。全サンプルを同じ許容誤差で判定する。 */
type RunSnapshot = {source: string; task: string; language: string | undefined; runner: string; explicit: string | undefined; allowableError: number | undefined};

class EasyTest {
	private readonly dock: Dock;
	private readonly panel: TestPanel;
	private readonly savedCodes: SavedCodes;
	private readonly siteButtons: SiteButtons;
	private readonly resultList = h("div", {className: "row"});
	private readonly selection: RunnerSelection;
	private readonly session: TestSession;
	private readonly environmentView: EnvironmentView = {
		show: (candidates, selected, state) => this.showEnvironment(candidates, selected, state),
	};
	private task = "";
	/** 準備中の表示だけに使い、実行する入出力例は毎回読み直す。 */
	private sampleCount?: {task: string; count: number};
	/** 準備中または判定中の操作数。重ねて実行したときは最後の操作が終わってから許容誤差の欄を戻す。 */
	private activeRuns = 0;
	private currentRunner = "";
	/** パネルの欄で押したキーを、まだ離していないか。 */
	private panelKeyHeld = false;
	private readonly site: JudgeSite;
	private readonly context: Context;

	constructor(site: JudgeSite, context: Context) {
		this.site = site;
		this.context = context;
		const {options, state, translate, openSettings, runners} = context;
		const policy = runnerPolicy(() => context.storedOptions("easy-test"));
		this.selection = new RunnerSelection(() => site.language(), runners, state, {
			site: context.judge?.id ?? "",
			external: () => policy().external,
			retry: () => policy().retry,
			source: () => site.sourceCode(),
			linkedServer: () => context.localRunner.endpointUrl,
			// 設定画面で変えた順を次のテストから使うので、起動時の値は使わない
			priority: ({family}) => {
				const {orders} = policy();
				if (!orders) return ["local", "judge", "browser"];
				return family !== null && Object.hasOwn(orders, family) ? orders[family] : undefined;
			},
		});
		this.session = new TestSession(runners, this.selection, {
			onBusyChange: () => this.updateRunnable(),
			onPendingChange: () => this.siteButtons.showPendingState(),
		});
		this.siteButtons = new SiteButtons({
			site,
			translate,
			shortcuts: context.shortcuts,
			target: context.judge?.submission,
			submitPending: () => this.session.submitPending,
			testPending: () => this.session.testPending,
			samples: () => this.readSamples(),
			actions: {
				testAndSubmit: () => void this.testAndSubmit(),
				cancelSubmit: () => this.session.cancelSubmit(),
				testAll: () => void this.testAll(),
				cancelTests: () => this.session.cancelTests(),
				restore: () => this.restore(),
				runSample: sample => void this.runSample(sample),
			},
		});
		this.savedCodes = new SavedCodes(state, options.savedCodeLimit);
		this.dock = createDock({
			css: [pageButtonCss, gearCss, css].join("\n"),
			toggleLabel: "Easy Test+",
			closeLabel: translate("settings.close"),
			footer: createSettingsButton(translate, () => openSettings("easy-test")),
		});
		this.panel = createTestPanel(translate, options.allowableError, {onRun: () => void this.runPanel()});
		this.dock.addTab(translate("easyTest.inputTab"), this.panel.element);
	}

	start(): void {
		injectStyle(resultRowCss);
		this.panel.environment.addEventListener("change", () => {
			const value = this.panel.environment.value;
			if (value === "refresh" || value === "load-wandbox") {
				this.panel.environment.value = this.selection.explicit ?? "";
				if (value === "refresh") this.context.runners.recover();
				void this.selection.refresh(this.environmentView, value === "load-wandbox");
				return;
			}
			this.selection.remember(value);
			this.selection.select(this.environmentView);
		});
		window.addEventListener("focus", () => {
			void this.selection.recheck(this.environmentView, () => this.activeRuns > 0);
		});
		this.site.onLanguageChange(() => void this.refreshEnvironment());
		void this.refreshEnvironment();
		this.site.labelSourceInput?.(this.context.translate("easyTest.sourceInput"));
		this.mount();
		this.watchSource();
		this.registerShortcuts();
	}

	/** 問題の画面が作り直されたら置き直し、問題の画面が無ければパネルも隠す。 */
	remount(): void {
		const visible = this.site.mounts.testButtons !== null;
		this.dock.setHidden(!visible);
		this.mount();
		if (visible) void this.selection.ready(this.environmentView);
	}

	/** サイトの画面にボタンと結果の欄を置く。 */
	private mount(): void {
		this.resultList.remove();
		// 別の問題へ移ったら、前の問題の結果は残さない
		const task = this.site.taskUri();
		if (task !== this.task) this.resultList.replaceChildren();
		this.task = task;
		this.siteButtons.place();
		const {results} = this.site.mounts;
		if (results instanceof Element) results.append(this.resultList);
		this.siteButtons.placeSampleButtons();
	}

	/** 選んでいる言語を Local Runner が扱えるときだけ、編集中のコードをコンパイルしておく。 */
	private watchSource(): void {
		let timer: ReturnType<typeof setTimeout> | undefined;
		const prepare = (): void => {
			const code = this.site.sourceCode();
			if (this.selection.stale) return;
			if (!this.activeRuns) this.selection.select(this.environmentView);
			if (!this.context.options.precompile) return;
			const runner = this.selection.local();
			if (code) void runner?.prepare?.(code)?.catch(() => undefined);
		};
		const schedule = (): void => {
			clearTimeout(timer);
			timer = setTimeout(() => void this.selection.settled().then(prepare), PRECOMPILE_DELAY_MS);
		};
		this.site.onSourceChange(schedule);
		schedule();
	}

	/** キーはショートカットキーの機能の設定で決める。 */
	private registerShortcuts(): void {
		const {shortcuts} = this.context;
		const handled = (action: () => void) => () => {
			// 問題の画面が無い間は、キーをサイトに渡す
			if (this.site.onViewChange && this.site.mounts.testButtons === null) return false;
			action();
			return true;
		};
		shortcuts.register(SHORTCUT_ACTIONS.testAndSubmit, handled(() => this.submitKey()));
		shortcuts.register(SHORTCUT_ACTIONS.testAll, handled(() => void this.testAll()));
		shortcuts.register(SHORTCUT_ACTIONS.toggleEasyTest, handled(() => this.dock.toggle()));
	}

	/** パネルの欄では、書いた入力だけを実行する。 */
	private submitKey(): void {
		// 実行すると結果のタブへ移って欄のフォーカスが外れるので、押し続けたキーで提出しないようにする
		if (this.panelKeyHeld) return;
		if (!this.panel.fieldFocused()) {
			void this.testAndSubmit();
			return;
		}
		this.panelKeyHeld = true;
		window.addEventListener("keyup", () => {
			this.panelKeyHeld = false;
		}, {once: true, capture: true});
		this.panel.run();
	}

	private refreshEnvironment(): Promise<void> {
		return this.selection.refresh(this.environmentView);
	}

	/** 実行環境の候補を `<select>` に反映する。 */
	private showEnvironment(candidates: readonly CodeRunner[], selected: string | undefined, state: EnvironmentState): void {
		const {environment} = this.panel;
		const {explicit, automatic, skipped} = state;
		const t = this.context.translate;
		const reason = explicit ? t("easyTest.manual") : skipped ? t("easyTest.skipped") : t("easyTest.preferred");
		const cpp = this.site.language()?.family === "cpp";
		const acl = (runner: CodeRunner) => cpp ? t(`easyTest.acl.${aclSupport(runner.kind, runner.label)}`) : "";
		const options = candidates.filter(item => !item.backgroundList && !(item.resolve && item.kind === "wandbox")).map(item => {
			const remaining = state.remaining(item);
			const status = remaining > 0 ? t("easyTest.later").replace("{minutes}", String(Math.ceil(remaining / 60_000)))
				: item.resolve ? t("easyTest.pending") : item.kind === "local" ? t("easyTest.connected") : "";
			return environmentOption(item.id, item.label, "", [acl(item), status].filter(Boolean).join(" · "));
		});
		if (automatic) options.unshift(environmentOption("", automatic.label, t("easyTest.autoRunner"), acl(automatic) || (skipped ? t("easyTest.skipped") : "")));
		else options.push(h("option", {value: "", textContent: this.context.translate("easyTest.noEnvironment")}));
		if (explicit && !candidates.some(({id}) => id === explicit)) {
			options.push(h("option", {value: explicit, textContent: explicit + " — " + this.context.translate("easyTest.noEnvironment")}));
		}
		if (this.selection.external && !candidates.some(candidate => candidate.kind === "wandbox" && !candidate.resolve)) {
			options.push(h("option", {value: "load-wandbox", textContent: this.context.translate("easyTest.loadWandbox")}));
		}
		options.push(h("option", {value: "refresh", textContent: this.context.translate("easyTest.refresh")}));
		environment.title = [reason, !this.selection.external && t("easyTest.blocked")].filter(Boolean).join(" · ");
		if (environment.options.length !== options.length || options.some((item, i) =>
			item.value !== environment.options[i]?.value || item.title !== environment.options[i]?.title || item.textContent !== environment.options[i]?.textContent)) {
			replaceEnvironments(environment, options);
		}
		environment.value = explicit ?? "";
		this.currentRunner = selected ?? "";
		this.updateRunnable();
	}

	private updateRunnable(): void {
		// 候補を読み込んでいる間も、実行の操作を受け付ける。
		const runnable = this.site.language() !== null && !this.session.busy;
		this.panel.setRunnable(runnable);
		this.siteButtons.setRunnable(runnable);
	}

	private snapshot(allowableError?: number): RunSnapshot {
		const explicit = this.selection.explicit;
		return {source: this.site.sourceCode(), task: this.site.taskUri(), language: this.site.language()?.id, runner: this.currentRunner, explicit, allowableError};
	}

	private matches(snapshot: RunSnapshot, checkRunner = true): boolean {
		const current = this.snapshot();
		return current.source === snapshot.source && current.task === snapshot.task && current.language === snapshot.language
			&& current.explicit === snapshot.explicit && (!checkRunner || current.runner === snapshot.runner);
	}

	/** 実行、提出、コードの復元を進められない理由を、画面の隅の通知で知らせる。ブラウザのダイアログは、操作を止めるので使わない。 */
	private warn(detail: MessageKey): void {
		showActionWarning({place: this.context.options.notification, title: this.context.translate("easyTest.title"), detail: this.context.translate(detail)});
	}

	private changed(): void {
		this.warn("easyTest.submitChanged");
	}

	private async withPreparedRun<T>(run: (snapshot: RunSnapshot, startedAt: number) => Promise<T>): Promise<T | false> {
		const startedAt = performance.now();
		this.activeRuns++;
		this.panel.setAllowableErrorLocked(true);
		try {
			const allowableError = this.panel.allowableError();
			if (allowableError === null) {
				this.warn("easyTest.invalidAllowableError");
				return false;
			}
			if (!await this.context.paste.settled() || !this.hasSource()) return false;
			const before = this.snapshot();
			await this.selection.ready(this.environmentView);
			if (!this.matches(before, false)) {
				this.changed();
				return false;
			}
			if (!this.selection.candidates.some(({id}) => id === this.currentRunner)) {
				this.warn("easyTest.environmentNotFound");
				return false;
			}
			return await run(this.snapshot(allowableError), startedAt);
		} finally {
			if (--this.activeRuns === 0) this.panel.setAllowableErrorLocked(false);
		}
	}

	private createResultTab(title: string, result: Promise<RunResult | false>): DockTab {
		const pane = h("div");
		let view: ReturnType<typeof createResultView> | undefined;
		let completed: RunResult | undefined;
		const tab = this.dock.addTab(`#${this.session.nextNumber()} ${title}`, pane, {
			closable: true, onSelect: () => {
				if (view) return;
				view = createResultView(this.context.translate);
				pane.append(view.element);
				if (completed) view.show(completed);
			}
		});
		void result.then(value => {
			if (!value) return tab.close();
			// 失敗した実行先は後ろに回るので、次のテストで選ぶ環境を選び直す
			if (value.switched || value.status === "IE") this.selection.select(this.environmentView);
			completed = value;
			view?.show(value);
			const tone = toneOf(value.status);
			if (tone) tab.setTone(tone);
		});
		return tab;
	}

	private execute(testCase: TestCase, snapshot: RunSnapshot, options: RunOptions = {}): Promise<RunResult> {
		if (!options.runGroupId) this.savedCodes.save(snapshot.task, snapshot.source);
		return this.session.start(testCase, snapshot.source, snapshot.runner, snapshot.allowableError, options);
	}

	/** ソースが空なら知らせる。サイトのエディタを読めなかったときに、空のコードを実行しないようにする。 */
	private hasSource(): boolean {
		if (this.site.sourceCode()) return true;
		this.warn("easyTest.noSource");
		return false;
	}

	private runPanel() {
		const {input, expected} = this.panel;
		return this.runSample({title: "Run", input: input.value, output: expected.value || null});
	}

	private runSample(sample: TestCase) {
		const result = this.withPreparedRun(snapshot => this.execute(sample, snapshot));
		this.createResultTab(sample.title, result).show();
	}

	private async readSamples(): Promise<readonly SampleCase[]> {
		const task = this.site.taskUri();
		const samples = await this.site.samples().catch((error: unknown) => {
			this.context.logger.debug("Could not read the samples", error);
			return [];
		});
		if (task === this.site.taskUri()) this.sampleCount = {task, count: samples.length};
		return samples;
	}

	/** 実行環境やサンプルの取得を待つ間も、今回の行を先頭に表示する。 */
	private prepareSamples(batch: SampleBatch, withdraw?: () => void) {
		const count = this.sampleCount?.task === this.site.taskUri() ? this.sampleCount.count : 0;
		const row = createResultRow(count, this.context.translate, () => {
			batch.stop();
			withdraw?.();
		});
		this.resultList.prepend(row.element);
		batch.onStop(row.removeWaiting);
		return this.withPreparedRun((snapshot, startedAt) =>
			this.runSamples(snapshot, startedAt, batch, row, !!withdraw)
		).finally(row.removeWaiting);
	}

	/** 全問正解なら、提出前の確認に使う実行時の入力を返す。ソースが空か、サンプルを読めなければ何も実行しない。 */
	private async runSamples(snapshot: RunSnapshot, startedAt: number, batch: SampleBatch, row: ResultRow, submitting: boolean): Promise<RunSnapshot | false> {
		if (batch.isStopped) return false;
		const samples = await this.readSamples();
		// 準備の間に中止されたら、何も始めない
		if (batch.isStopped) return false;
		if (samples.length === 0) {
			this.warn("easyTest.noSamples");
			return false;
		}
		if (!this.matches(snapshot)) {
			this.changed();
			return false;
		}
		this.savedCodes.save(snapshot.task, snapshot.source);
		const runGroupId = crypto.randomUUID();
		const executions = samples.map(sample => {
			const result = this.execute(sample, snapshot, {runGroupId});
			return {result, tab: this.createResultTab(sample.title, result)};
		});
		batch.onStop(() => this.session.stop(runGroupId));
		// 次に開いたときは、このテストの先頭の結果から見られるようにする
		executions[0]?.tab.select();
		row.start(samples.length, () => {
			for (const {tab} of executions) tab.close();
		});
		// 開始の状態を一度確定させる。描画の前に結果がそろうと、進捗のバーが伸びる動きが出ない
		row.element.getBoundingClientRect();
		for (const {result, tab} of executions) row.track(result, () => tab.show());
		const results = await Promise.all(executions.map(({result}) => result));
		row.showElapsed(performance.now() - startedAt);
		if (submitting && results.some(result => result.switched)) {
			this.warn("easyTest.switched");
			return false;
		}
		return results.every(({status}) => status === "AC") ? snapshot : false;
	}

	private testAll() {
		return this.session.testAll(batch => this.prepareSamples(batch));
	}

	private async testAndSubmit(): Promise<void> {
		let tested: RunSnapshot | false = false;
		await this.session.testAndSubmit(async (batch, withdraw) => {
			tested = await this.prepareSamples(batch, withdraw);
			return !!tested && await this.context.paste.settled();
		}, () => {
			if (tested && this.matches(tested)) this.site.submit();
			else this.changed();
		});
	}

	private restore(): void {
		const {translate} = this.context;
		const code = this.savedCodes.find(this.site.taskUri());
		if (code === null) {
			this.warn("easyTest.noSavedCode");
		} else if (!this.site.sourceCode() || window.confirm(translate("easyTest.restoreConfirm"))) {
			this.site.setSourceCode(code);
		}
	}
}

export const easyTest = defineFeature({
	id: "easy-test",
	title: "easyTest.title",
	description: "easyTest.description",
	category: "category.execution",
	defaultEnabled: false,
	routes: [
		"atcoder:task", "atcoder:submit", "yukicoder:problem", "codeforces:problem",
		"aoj:page", "libraryChecker:page", "libraryChecker:submission",
	],
	phase: "ready",
	options: featureOptions,
	liveOptions: ["runnerOrder", "external", "retry"],
	async start(context) {
		const site = await context.judgeSite();
		if (!site) return;
		if (!site.onViewChange) {
			new EasyTest(site, context).start();
			return;
		}
		// 問題の画面が現れてから作り、問題が切り替わるたびに置き直す
		let easyTest: EasyTest | null = null;
		site.onViewChange(() => {
			if (easyTest) {
				easyTest.remount();
			} else if (site.mounts.testButtons !== null) {
				easyTest = new EasyTest(site, context);
				easyTest.start();
			}
		});
	},
});
