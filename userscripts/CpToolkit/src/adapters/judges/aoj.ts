import {safeJsonParse} from "@cp-tools/shared";
import type {JudgeMounts, SampleBlockRef, SampleCase} from "@application/ports/judge-site";
import type {HttpClient} from "@application/ports/services";
import {watchDomChanges} from "@adapters/page/dom-changes";
import {type AceEditor, pageGlobals} from "@adapters/page/globals";
import {headingText, nextPre, samplesAfter, SinglePageSite} from "./single-page-site";

/** data/judges/aoj.yaml の connect と同じホスト。問題文の言語に関係なく、入出力例を取得できる。 */
const SAMPLE_API_URL = "https://judgedat.u-aizu.ac.jp/testcases/samples/";
/** コースの問題は ITP1_1_A の形、それ以外は4桁の番号。 */
const PROBLEM_ID_PATTERN = /\/(\d{4}|[A-Z]+\d*_\d+_[A-Z])\/?$/;
/**
 * 提出の詳細や解答の解説なども、同じ ID とクラスの部品でコードを表示する。
 * 言語の選択欄があるのは解く画面だけなので、エディタはその隣に限る。
 */
const EDITOR_TOP = "#editorTop:has(.el-select)";
const EDITOR = `${EDITOR_TOP} ~ #editor`;
const FOOTER = `${EDITOR_TOP} ~ .editorFooter`;
const LANGUAGE_INPUT = "#editorTop .el-select input";
/** 言語の種類を判定できる表記にそろえる。AOJ の「Python」は Python 2。 */
const LANGUAGE_LABELS: Readonly<Record<string, string>> = {JAVA: "Java", Python: "Python 2"};

type ApiSample = {readonly serial: number; readonly in: string; readonly out: string};

/** 問題文の「Sample Input 1」などの見出し。「Output for the Sample Input 1」は除く。 */
function sampleHeadings(): Element[] {
	return [...document.querySelectorAll(".problemBody h2, .problemBody h3")].filter(heading => {
		const text = headingText(heading);
		return /sample|example|例|サンプル/i.test(text) && /input|入力/i.test(text) && !/output|出力/i.test(text);
	});
}

/** 入力の pre の次の見出しが出力なら、その見出し。 */
function outputHeadingAfter(input: Element): Element | null {
	let next = input.nextElementSibling;
	while (next && !/^H\d$/.test(next.tagName)) next = next.nextElementSibling;
	return next && /output|出力/i.test(headingText(next)) ? next : null;
}

function outputAfter(input: Element): Element | null {
	const heading = outputHeadingAfter(input);
	return heading && nextPre(heading);
}

/** 画面にある入出力例。出力にも見出しがある。 */
export function aojSampleBlocks(): SampleBlockRef[] {
	return sampleHeadings().flatMap(heading => {
		const input = nextPre(heading);
		if (!input) return [];
		const outputHeading = outputHeadingAfter(input);
		const output = outputHeading && nextPre(outputHeading);
		const blocks: SampleBlockRef[] = [{heading, block: input, part: "input"}];
		if (outputHeading && output) blocks.push({heading: outputHeading, block: output, part: "output"});
		return blocks;
	});
}

/** 表示している問題の名前。見出しの無い問題では空。 */
export function aojProblemName(): string {
	return document.querySelector(".problemBody h1")?.textContent?.trim() ?? "";
}

/** 提出のボタン。「Sign In」や「Clear」も同じクラスを持つので、文言で選ぶ。ログインしていなければ null。 */
export function aojSubmitButton(): HTMLElement | null {
	const buttons = [...document.querySelectorAll<HTMLElement>(`${FOOTER} .submitBtn`)];
	return buttons.find(button => button.textContent?.trim() === "Submit") ?? null;
}

/** AOJ の問題ページ。ページを読み込み直さずに問題を移る。 */
export class AojSite extends SinglePageSite {
	readonly id = "aoj";
	protected readonly languageOption = ".el-select-dropdown__item";
	protected readonly editorElement = EDITOR;
	private readonly http: HttpClient;
	private readonly cache = new Map<string, Promise<readonly ApiSample[]>>();

	constructor(http: HttpClient) {
		super();
		this.http = http;
	}

	get mounts(): JudgeMounts {
		const footer = document.querySelector(FOOTER);
		return {
			testButtons: footer,
			// エディタの枠の末尾。ジャッジの結果の表より前になる
			results: footer?.parentElement ?? null,
		};
	}

	private get editor(): AceEditor | null {
		const element = pageGlobals().document?.querySelector(EDITOR);
		return element ? pageGlobals().ace?.edit(element) ?? null : null;
	}

	override onLanguageChange(listener: () => void): void {
		let previous = this.selectedLanguage()?.id;
		const check = (): void => {
			const current = this.selectedLanguage()?.id;
			if (current === previous) return;
			previous = current;
			if (current) listener();
		};
		super.onLanguageChange(check);
		// ボタンでの切り替えや再読み込み時の復元では、選択肢のクリックが発生しない。
		watchDomChanges(check);
	}

	sourceCode(): string {
		return this.editor?.getValue() ?? "";
	}

	setSourceCode(code: string): void {
		this.editor?.getSession().setValue(code);
	}

	submit(): void {
		aojSubmitButton()?.click();
	}

	/** API に入出力例がないときや取得に失敗したときは、問題文から読む。 */
	async samples(): Promise<readonly SampleCase[]> {
		const problemId = PROBLEM_ID_PATTERN.exec(location.pathname)?.[1];
		if (!problemId) return [];
		const samples = await this.fetchSamples(problemId).catch(() => []);
		const headings = sampleHeadings();
		if (samples.length === 0) return samplesAfter(headings, outputAfter);
		return samples.map((sample, index) => {
			const heading = headings.length === samples.length ? headings[index] : undefined;
			return {title: `Sample ${index + 1}`, input: sample.in, output: sample.out, anchors: heading ? [heading] : []};
		});
	}

	protected selectedLanguage(): {id: string; label: string} | null {
		const value = document.querySelector<HTMLInputElement>(LANGUAGE_INPUT)?.value;
		return value ? {id: value, label: LANGUAGE_LABELS[value] ?? value} : null;
	}

	protected viewElements(): readonly unknown[] {
		const footer = document.querySelector(FOOTER);
		return footer ? [location.pathname, footer, ...sampleHeadings()] : [];
	}

	private fetchSamples(problemId: string): Promise<readonly ApiSample[]> {
		let samples = this.cache.get(problemId);
		if (!samples) {
			samples = this.http.send({url: `${SAMPLE_API_URL}${problemId}`}).then(({status, text}) => {
				const list = safeJsonParse<unknown>(text, null);
				if (status !== 200 || !Array.isArray(list)) throw new Error(`Samples are not available: ${problemId}`);
				return (list as ApiSample[]).toSorted((a, b) => a.serial - b.serial);
			});
			this.cache.set(problemId, samples);
			// 取得に失敗したら、次に使うときに取り直す
			samples.catch(() => this.cache.delete(problemId));
		}
		return samples;
	}
}
