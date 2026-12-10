import type {JudgeMounts, SampleCase} from "@application/ports/judge-site";
import {type MonacoEditor, pageGlobals} from "@adapters/page/globals";
import {SinglePageSite} from "./single-page-site";

/** 提出欄は、エディタを持つフォーム。エディタが作られるまでは null。エディタの部品はフォームの外にもできる。 */
function submitForm(): HTMLFormElement | null {
	return document.querySelector("form .monaco-editor")?.closest("form") ?? null;
}

function submitButton(): HTMLButtonElement | null {
	return submitForm()?.querySelector<HTMLButtonElement>('button[type="submit"]') ?? null;
}

/** 入出力例の「#1」などの見出し。 */
function sampleHeadings(): Element[] {
	return [...document.querySelectorAll("h3")].filter((heading) => /^#\d+$/.test(heading.textContent?.trim() ?? ""));
}

/** element の後ろの最初の pre。Easy Test+ が置いた Run ボタンは飛ばし、次の見出しまでに無ければ null。 */
function nextPre(element: Element): Element | null {
	let next = element.nextElementSibling;
	while (next && next.tagName !== "PRE" && !/^H\d$/.test(next.tagName)) next = next.nextElementSibling;
	return next?.tagName === "PRE" ? next : null;
}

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
		return editors.find((editor) => editor.getModel() && !editor.getRawOptions?.().readOnly && editor.getDomNode?.()?.closest("form")) ?? null;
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
		const samples: SampleCase[] = [];
		for (const heading of sampleHeadings()) {
			const input = nextPre(heading);
			const output = input && nextPre(input);
			if (!input || !output) return [];
			samples.push({
				title: `Sample ${samples.length + 1}`,
				input: input.textContent ?? "",
				output: output.textContent ?? "",
				anchors: [heading],
			});
		}
		return samples;
	}
}
