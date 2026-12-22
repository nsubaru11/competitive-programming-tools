import type {JudgeMounts, SampleBlockRef, SampleCase} from "@application/ports/judge-site";
import type {PageBridge} from "@application/ports/page-bridge";
import {type CodeMirrorContent, type CodeMirrorView, pageGlobals} from "@adapters/page/globals";
import {headingText} from "@adapters/page/problem-heading";
import {JudgeSiteBase} from "./site-base";

const EDITOR_CONTENT = ".cm-source-editor .cm-content";

/** 入力サンプルの見出しと中身。サイトのコピーと同じく、入力だけを扱う。 */
export function yukicoderSampleBlocks(): SampleBlockRef[] {
	return [...document.querySelectorAll(".sample")].flatMap(sample => {
		const heading = sample.querySelector(":scope > h5");
		const block = sample.querySelector("pre");
		return heading && block ? [{heading, block, part: "input" as const, newlineAtEnd: true}] : [];
	});
}

/** yukicoder の問題ページと提出ページ。エディタ（CodeMirror）は後から作られる。 */
export class YukicoderSite extends JudgeSiteBase {
	readonly id = "yukicoder";
	readonly buttonsInHeading = true;

	constructor(bridge: PageBridge) {
		super(bridge);
	}

	get mounts(): JudgeMounts {
		return {
			testButtons: document.querySelector("#submit_form"),
			results: document.querySelector("#content"),
		};
	}

	protected get languageSelect(): HTMLSelectElement | null {
		return document.querySelector("#lang");
	}

	private get textarea(): HTMLTextAreaElement | null {
		return document.querySelector("#source");
	}

	private get editor(): CodeMirrorView | null {
		const content = pageGlobals().document?.querySelector<CodeMirrorContent>(EDITOR_CONTENT);
		return content?.cmTile?.view ?? null;
	}

	/** 同じ問題に問題 ID の URL と No の URL があるので、No の URL にそろえる。 */
	override taskUri(): string {
		const number = /^No\.(\d+)/.exec(headingText("#content h3"))?.[1];
		if (!number || !/^\/problems\/(?:no\/)?\d+\/?$/.test(location.pathname)) return location.href;
		return `${location.origin}/problems/no/${number}`;
	}

	/** エディタはページの読み込みより後に作られるので、現れるのを待って編集を監視する。 */
	override onSourceChange(listener: () => void): void {
		const watch = (): boolean => {
			const content = document.querySelector(EDITOR_CONTENT);
			if (!content) return false;
			new MutationObserver(listener).observe(content, {childList: true, subtree: true, characterData: true});
			return true;
		};
		const host = document.querySelector("#rich_source")?.parentElement;
		if (watch() || !host) return;
		const waiting = new MutationObserver(() => {
			if (watch()) waiting.disconnect();
		});
		waiting.observe(host, {childList: true, subtree: true});
	}

	sourceCode(): string {
		const textarea = this.textarea;
		if (textarea && textarea.offsetParent !== null) return textarea.value;
		return this.editor?.state.doc.toString() ?? "";
	}

	setSourceCode(code: string): void {
		if (this.textarea) this.textarea.value = code;
		const editor = this.editor;
		editor?.dispatch({changes: {from: 0, to: editor.state.doc.length, insert: code}});
	}

	submit(): void {
		document.querySelector<HTMLElement>('#submit_form input[type="submit"]')?.click();
	}

	async samples(): Promise<readonly SampleCase[]> {
		const samples: SampleCase[] = [];
		for (const sample of document.querySelectorAll(".sample")) {
			const [input, output] = sample.querySelectorAll("pre");
			if (!input || !output) return [];
			samples.push({
				title: `Sample ${samples.length + 1}`,
				input: input.textContent ?? "",
				output: output.textContent ?? "",
				anchors: [sample.querySelector(":scope > h5") ?? sample],
			});
		}
		return samples;
	}
}
