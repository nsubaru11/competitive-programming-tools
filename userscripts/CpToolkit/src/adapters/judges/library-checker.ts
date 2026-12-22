import type {JudgeMounts, SampleBlockRef, SampleCase} from "@application/ports/judge-site";
import {type MonacoEditor, pageGlobals} from "@adapters/page/globals";
import {headingText, nextPre, samplesAfter, SinglePageSite} from "./single-page-site";

/** 提出欄は、エディタを持つフォーム。エディタが作られるまでは null。エディタの部品はフォームの外にもできる。 */
function submitForm(): HTMLFormElement | null {
	return document.querySelector("form .monaco-editor")?.closest("form") ?? null;
}

function submitButton(): HTMLButtonElement | null {
	return submitForm()?.querySelector<HTMLButtonElement>('button[type="submit"]') ?? null;
}

/** 入出力例の「#1」などの見出し。 */
function sampleHeadings(): Element[] {
	return [...document.querySelectorAll("h3")].filter(heading => /^#\d+$/.test(headingText(heading)));
}

/** 画面にある入出力例。見出しは例ごとに1つで、入力と出力の pre が続く。 */
export function libraryCheckerSampleBlocks(): SampleBlockRef[] {
	return sampleHeadings().flatMap(heading => {
		const input = nextPre(heading);
		if (!input) return [];
		const output = nextPre(input);
		const blocks: SampleBlockRef[] = [{heading, block: input, part: "input"}];
		if (output) blocks.push({heading, block: output, part: "output"});
		return blocks;
	});
}

/** Library Checker の問題ページ。ページを読み込み直さずに問題を移る。エディタは Monaco。 */
export class LibraryCheckerSite extends SinglePageSite {
	readonly id = "libraryChecker";
	protected readonly languageOption = '[role="option"]';
	protected readonly editorElement = ".monaco-editor";

	get mounts(): JudgeMounts {
		return {
			testButtons: submitButton()?.parentElement ?? null,
			results: submitForm()?.parentElement ?? null,
		};
	}

	private get editor(): MonacoEditor | null {
		const editors = pageGlobals().monaco?.editor.getEditors() ?? [];
		return editors.find(editor => editor.getModel() && !editor.getRawOptions?.().readOnly && editor.getDomNode?.()?.closest("form")) ?? null;
	}

	sourceCode(): string {
		return this.editor?.getModel()?.getValue() ?? "";
	}

	setSourceCode(code: string): void {
		this.editor?.getModel()?.setValue(code);
	}

	submit(): void {
		submitButton()?.click();
	}

	async samples(): Promise<readonly SampleCase[]> {
		return samplesAfter(sampleHeadings(), nextPre);
	}

	protected selectedLanguage(): {id: string; label: string} | null {
		const selected = submitForm()?.querySelector('[role="combobox"]');
		const id = selected?.parentElement?.querySelector("input")?.value;
		const label = selected?.textContent?.trim();
		// 未選択のときは、欄に見出しの文字が出る
		return id && label ? {id, label} : null;
	}

	protected viewElements(): readonly unknown[] {
		const button = submitButton();
		return button ? [location.pathname, button, ...sampleHeadings()] : [];
	}
}
