import type {MessageKey, Translate} from "@catalog/messages";
import type {SubmissionTarget} from "@domain/page/route";
import type {JudgeSite, SampleCase} from "@application/ports/judge-site";
import {SHORTCUT_ACTIONS, type ShortcutActions} from "@application/shortcuts/shortcut-actions";
import {placeCodeTool} from "@ui/button/code-tools";
import {PAGE_BUTTON_CLASS} from "@ui/button/page-button";
import {placeSampleButton} from "@ui/button/sample-buttons";
import {h} from "@ui/element";
import {addTooltip} from "@ui/tooltip/tooltip";

type Actions = {
	testAndSubmit(): void;
	cancelSubmit(): void;
	testAll(): void;
	restore(): void;
	runSample(sample: SampleCase): void;
};

type Options = {
	readonly site: JudgeSite;
	readonly actions: Actions;
	readonly translate: Translate;
	readonly shortcuts: ShortcutActions;
	readonly target: SubmissionTarget | undefined;
	/** 提出の予定があるか。あれば、Test & Submit のボタンを中止のボタンにする。 */
	readonly submitPending: () => boolean;
	readonly samples: () => Promise<readonly SampleCase[]>;
};

/** Easy Test+ がサイトの画面に置くボタン。 */
export class SiteButtons {
	private readonly options: Options;
	/** サイトの画面に置いた要素。画面が作り直されたら置き直す。 */
	private readonly placed: Element[] = [];
	/** 実行できないときに、見た目を変えるボタン。 */
	private readonly runButtons: HTMLElement[] = [];
	private submitButton: HTMLButtonElement | undefined;
	/** 置き直した回数。前の画面のサンプルを読み終えても、ボタンは置かない。 */
	private generation = 0;
	private runnable = false;

	constructor(options: Options) {
		this.options = options;
	}

	/** 前に置いたボタンを外して、テストと提出、復元のボタンを置き直す。例の Run は placeSampleButtons で置く。 */
	place(): void {
		for (const element of this.placed.splice(0)) element.remove();
		this.runButtons.length = 0;
		this.submitButton = undefined;
		this.placeTestButtons();
		this.placeRestoreButton();
	}

	setRunnable(runnable: boolean): void {
		this.runnable = runnable;
		for (const button of this.runButtons) button.classList.toggle("disabled", !runnable);
		this.showSubmitState();
	}

	showSubmitState(): void {
		const button = this.submitButton;
		if (!button) return;
		const pending = this.options.submitPending();
		button.textContent = this.options.translate(pending ? "easyTest.cancelSubmit" : "easyTest.testAndSubmit");
		button.classList.toggle("btn-info", !pending);
		button.classList.toggle("btn-warning", pending);
		button.classList.toggle("disabled", !pending && !this.runnable);
	}

	/** 実行中でも次の実行を受け付けるので、見た目だけを切り替える。 */
	private createButton(label: string, className: string, onClick: () => void): HTMLButtonElement {
		const button = h("button", {
			type: "button",
			className: `btn ${className} ${PAGE_BUTTON_CLASS}`,
			textContent: label,
			onclick: onClick,
		});
		button.classList.toggle("disabled", !this.runnable);
		this.runButtons.push(button);
		return button;
	}

	private createTestButton(label: MessageKey, className: string, shortcut: () => string | null, onClick: () => void): HTMLButtonElement {
		const button = this.createButton(this.options.translate(label), className, onClick);
		addTooltip(() => button, shortcut);
		button.style.marginLeft = "1rem";
		return button;
	}

	private placeTestButtons(): void {
		const {site, actions, shortcuts, submitPending} = this.options;
		const {testButtons} = site.mounts;
		if (!(testButtons instanceof Element)) return;
		// 中止のボタンの間は、ショートカットでは中止できない
		const submitKey = (): string | null => submitPending() ? null : shortcuts.keyOf(SHORTCUT_ACTIONS.testAndSubmit);
		this.submitButton = this.createTestButton("easyTest.testAndSubmit", "btn-info", submitKey, () => {
			if (submitPending()) actions.cancelSubmit();
			else actions.testAndSubmit();
		});
		const testAllButton = this.createTestButton("easyTest.testAll", "btn-default btn-sm", () => shortcuts.keyOf(SHORTCUT_ACTIONS.testAll), () => actions.testAll());
		testButtons.append(this.submitButton, testAllButton);
		this.placed.push(this.submitButton, testAllButton);
		this.showSubmitState();
	}

	/** コードを書き換えるボタンは、テストと提出のボタンとは分けて、エディタの側に置く。 */
	private placeRestoreButton(): void {
		const {target, translate, actions} = this.options;
		if (!target) return;
		const button = h("button", {
			type: "button",
			className: `btn btn-danger btn-sm ${PAGE_BUTTON_CLASS}`,
			textContent: translate("easyTest.restore"),
			onclick: () => actions.restore(),
		});
		if (placeCodeTool(button, target.codeTools, {last: true})) this.placed.push(button);
	}

	placeSampleButtons(): void {
		const {site, samples, translate, actions} = this.options;
		const generation = ++this.generation;
		void samples().then((read) => {
			if (generation !== this.generation) return;
			const label = translate("easyTest.run");
			for (const sample of read) {
				for (const anchor of sample.anchors) {
					if (!(anchor instanceof Element)) continue;
					// 隣がサイトの通常の大きさのボタン(yukicoder のコピー)なら、大きさと縦の位置をそろえる
					const besideButton = anchor.matches(".btn:not(.btn-sm, .btn-xs)");
					const size = besideButton ? "btn-primary cp-site-size" : "btn-primary btn-sm";
					const button = this.createButton(label, size, () => actions.runSample(sample));
					button.style.marginLeft = "0.5em";
					if (site.buttonsInHeading) {
						placeSampleButton(anchor, button);
					} else {
						button.style.verticalAlign = besideButton ? "middle" : "top";
						anchor.after(button);
					}
					this.placed.push(button);
				}
			}
		});
	}
}
