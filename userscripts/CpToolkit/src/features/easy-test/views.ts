import type {Translate} from "@catalog/messages";
import {parseAllowableError, type RunResult} from "@domain/execution/result";
import {PAGE_BUTTON_CLASS} from "@ui/button/page-button";
import type {DockTone} from "@ui/dock/dock";
import {h} from "@ui/element";
import {gearIcon} from "@ui/icon/gear";

export function toneOf(status: string): DockTone | null {
	if (status === "AC") return "success";
	return status === "OK" ? null : "warning";
}

function resultField(label: string, rows: number): {element: HTMLElement; textarea: HTMLTextAreaElement} {
	const textarea = h("textarea", {rows, readOnly: true});
	return {textarea, element: h("label", {className: "result-field"}, label, textarea)};
}

/** 1回の実行結果を表示する要素を作る。結果が出るまでは空欄のまま表示する。 */
export function createResultView(translate: Translate): {element: HTMLElement; show(result: RunResult): void} {
	const input = resultField(translate("easyTest.standardInput"), 3);
	const expected = resultField(translate("easyTest.expectedOutput"), 3);
	const output = resultField(translate("easyTest.standardOutput"), 5);
	const error = resultField(translate("easyTest.standardError"), 5);
	expected.element.hidden = true;
	error.element.hidden = true;
	const runner = h("div", {hidden: true});
	const verdict = h("td");
	const exitCode = h("td");
	const execTime = h("td");
	const memory = h("td");
	const element = h(
		"div",
		{className: "result"},
		runner,
		h("div", {className: "result-inputs"}, input.element, expected.element),
		h(
			"table",
			{className: "result-stats"},
			h(
				"tbody",
				{},
				h(
					"tr",
					{},
					h("th", {textContent: translate("easyTest.verdict")}),
					h("th", {textContent: translate("easyTest.exitCode")}),
					h("th", {textContent: translate("easyTest.execTime")}),
					h("th", {textContent: translate("easyTest.memory")}),
				),
				h("tr", {}, verdict, exitCode, execTime, memory),
			),
		),
		h("div", {className: "result-outputs"}, output.element, error.element),
	);
	return {
		element,
		show(result) {
			runner.hidden = !result.runnerLabel;
			runner.textContent = result.runnerLabel ?? "";
			const tone = toneOf(result.status);
			if (tone) output.textarea.dataset.tone = tone;
			verdict.textContent = result.status;
			const verdictTone = result.status === "IE" ? "danger" : tone;
			if (verdictTone) verdict.dataset.tone = verdictTone;
			input.textarea.value = result.input;
			output.textarea.value = result.output ?? "";
			if (result.expectedOutput !== undefined) {
				expected.textarea.value = result.expectedOutput;
				expected.element.hidden = false;
			}
			const internalError = result.status === "IE" ? translate("easyTest.internalError") : "";
			// エラーの行番号を、エディタの行と取り違えないように知らせる
			const lineOffset = result.error && result.lineOffset
				? translate("easyTest.lineOffset").replace("{lines}", result.lineOffset > 0 ? `+${result.lineOffset}` : String(result.lineOffset))
				: "";
			const acl = result.aclUnsupported ? translate("easyTest.aclError") : "";
			const diagnostic = result.status === "CE" && !result.error?.trim() && !result.output?.trim()
				? translate("easyTest.noDiagnostic") : result.error;
			const errorText = [internalError, acl, lineOffset, diagnostic].filter(Boolean).join("\n");
			if (errorText) {
				error.textarea.value = errorText;
				error.element.hidden = false;
			}
			exitCode.textContent = String(result.exitCode ?? "");
			exitCode.dataset.tone = String(result.exitCode) === "0" ? "success" : "danger";
			execTime.textContent = result.execTime === undefined ? "" : `${result.execTime} ms`;
			if (result.allocatedMemory !== undefined) {
				memory.textContent = `${result.allocatedMemory} KB (${translate("easyTest.allocated")})`;
			} else {
				memory.textContent = result.memory === undefined ? "" : `${result.memory} KB`;
			}
		},
	};
}

export type ResultRow = {
	readonly element: HTMLElement;
	removeWaiting(): void;
	start(total: number, closeTabs: () => void): void;
	showElapsed(milliseconds: number): void;
	/** 1件分のラベルを追加し、結果が出たら進捗に反映する。 */
	track(result: Promise<RunResult>, onShow: () => void): void;
};

/** 同時に実行したサンプルの進捗をまとめて表示する行を作る。 */
export function createResultRow(knownCount: number, translate: Translate, onClose: () => void): ResultRow {
	const time = h("div", {className: "cp-et-time", textContent: new Date().toTimeString().slice(0, 8)});
	const bar = h("div", {className: "cp-et-progress-bar", textContent: knownCount ? `0 / ${knownCount}` : ""});
	let closeTabs: (() => void) | undefined;
	const waiting = h("span");
	if (!knownCount) waiting.textContent = translate("status.pending");
	for (let i = 0; i < knownCount; i++) waiting.append(h("span", {className: "cp-et-label", textContent: "WJ"}));
	const element = h(
		"div",
		{className: "cp-et-row"},
		h("button", {
			type: "button",
			className: "cp-et-close",
			textContent: "×",
			ariaLabel: translate("settings.close"),
			onclick() {
				element.remove();
				onClose();
				closeTabs?.();
			},
		}),
		h("div", {className: "cp-et-progress"}, bar),
		time,
		waiting,
	);
	let total = 0;
	let finished = 0;
	let accepted = 0;
	return {
		element,
		removeWaiting() {
			if (!total) element.remove();
		},
		start(count, close) {
			closeTabs = close;
			total = count;
			waiting.remove();
			bar.textContent = `0 / ${total}`;
		},
		showElapsed(milliseconds) {
			time.prepend(`${Math.round(milliseconds)} ms · `);
		},
		track(result, onShow) {
			const label = h("button", {type: "button", className: "cp-et-label", textContent: "WJ", onclick: onShow});
			element.append(label);
			void result.then(({status}) => {
				label.textContent = status;
				const tone = status === "IE" ? "danger" : toneOf(status);
				if (tone) label.dataset.tone = tone;
				finished++;
				if (status === "AC") accepted++;
				bar.textContent = `${finished} / ${total}`;
				bar.style.width = `${100 * finished / total}%`;
				if (finished === total) element.dataset.tone = accepted === total ? "success" : "warning";
			});
		},
	};
}

export type TestPanel = {
	readonly element: HTMLElement;
	readonly environment: HTMLSelectElement;
	readonly input: HTMLTextAreaElement;
	readonly expected: HTMLTextAreaElement;
	/** 許容誤差を使わないなら undefined、欄の値が数として正しくなければ null を返す。 */
	allowableError(): number | undefined | null;
	setAllowableErrorLocked(locked: boolean): void;
	setRunnable(runnable: boolean): void;
	/** 標準入力など、パネルの欄にフォーカスがあるか。 */
	fieldFocused(): boolean;
	/** 「この入力で実行」を押す。ボタンが無効の間は何もしない。 */
	run(): void;
};

/** 欄の名前と欄の1行。label で囲み、読み上げとクリックで名前と欄を結び付ける。 */
function formRow(name: string, control: HTMLElement): HTMLElement {
	return h("label", {className: "form-row"}, h("span", {className: "form-row-label", textContent: name}), control);
}

/** どのタブからも開けるように、パネルの下端に置く設定ボタン。 */
export function createSettingsButton(translate: Translate, onClick: () => void): HTMLButtonElement {
	return h("button", {type: "button", className: `${PAGE_BUTTON_CLASS} cp-row settings-button`, onclick: onClick},
		gearIcon(), translate("easyTest.settings"));
}

/** 任意の入力で実行するためのパネルを作る。 */
export function createTestPanel(translate: Translate, allowableError: string, {onRun}: {onRun: () => void}): TestPanel {
	const environment = h("select", {className: "environment"});
	const input = h("textarea", {rows: 3, placeholder: translate("easyTest.inputPlaceholder")});
	const expected = h("textarea", {rows: 3, placeholder: translate("easyTest.expectedPlaceholder")});
	const allowable = h("input", {type: "text", value: allowableError});
	// 数として読めない値（10^-6 など）は、欄を赤くして知らせる
	const markAllowable = (): void => {
		const invalid = useAllowable.checked && parseAllowableError(allowable.value) === null;
		allowable.setAttribute("aria-invalid", String(invalid));
		allowable.title = invalid ? translate("easyTest.invalidAllowableError") : "";
	};
	allowable.addEventListener("input", markAllowable);
	const useAllowable = h("input", {
		type: "checkbox",
		checked: true,
		onchange() {
			allowable.disabled = !useAllowable.checked;
			markAllowable();
		},
	});
	markAllowable();
	// 許容誤差の行は欄が2つあるので、label で囲まず、それぞれに名前を付ける
	const allowableName = translate("easyTest.allowableError");
	useAllowable.ariaLabel = allowableName;
	allowable.ariaLabel = allowableName;
	const allowableRow = h(
		"div",
		{className: "allowable-row"},
		h("span", {className: "form-row-label", textContent: allowableName}),
		h("div", {className: "input-group"}, h("span", {className: "input-group-addon"}, useAllowable), allowable),
	);
	const runButton = h("button", {
		type: "button",
		className: `${PAGE_BUTTON_CLASS} btn-primary cp-run cp-row run-button`,
		textContent: translate("easyTest.runInput"),
		onclick: onRun,
	});
	const element = h(
		"div",
		{className: "test-form"},
		formRow(translate("easyTest.environment"), environment),
		h("div", {}, formRow(translate("easyTest.standardInput"), input)),
		h("div", {}, formRow(translate("easyTest.expectedOutput"), expected), allowableRow),
		h("div", {className: "test-run"}, runButton),
	);
	return {
		element,
		environment,
		input,
		expected,
		allowableError() {
			return useAllowable.checked ? parseAllowableError(allowable.value) : undefined;
		},
		setAllowableErrorLocked(locked) {
			useAllowable.disabled = locked;
			allowable.disabled = locked || !useAllowable.checked;
		},
		setRunnable(runnable) {
			runButton.disabled = !runnable;
		},
		fieldFocused() {
			const root = element.getRootNode();
			const focused = root instanceof ShadowRoot ? root.activeElement : null;
			return element.contains(focused) && !!focused?.matches("textarea, input, select");
		},
		run() {
			runButton.click();
		},
	};
}
