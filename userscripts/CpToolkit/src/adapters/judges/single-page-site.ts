import {languageCatalog} from "@catalog/tables";
import {resolveFamily} from "@domain/execution/language";
import type {JudgeLanguage} from "@domain/execution/result";
import type {JudgeMounts, JudgeSite, SampleCase} from "@application/ports/judge-site";

/**
 * ページを読み込み直さずに問題が切り替わるサイト(AOJ、Library Checker)の、共通の操作。
 * 画面もエディタも作り直されるので、要素は持たず、使うたびに探す。
 */
export abstract class SinglePageSite implements JudgeSite {
	abstract readonly id: string;
	abstract readonly mounts: JudgeMounts;
	/** 言語の選択肢のセレクタ。 */
	protected abstract readonly languageOption: string;
	/** コードを入力する部品のセレクタ。 */
	protected abstract readonly editorElement: string;

	/** 選んでいる言語の ID と表示名。未選択なら null。 */
	protected abstract selectedLanguage(): {readonly id: string; readonly label: string} | null;

	/** 問題の画面の要素。どれかが変われば、画面が作り直されたとみなす。問題の画面が無ければ空。 */
	protected abstract viewElements(): readonly unknown[];

	abstract sourceCode(): string;

	abstract setSourceCode(code: string): void;

	abstract submit(): void;

	abstract samples(): Promise<readonly SampleCase[]>;

	taskUri(): string {
		return location.href;
	}

	language(): JudgeLanguage | null {
		const selected = this.selectedLanguage();
		return selected && {...selected, family: resolveFamily(languageCatalog, selected.label)};
	}

	/** 選択肢は開くまで作られないので、選んでいる言語だけを返す。 */
	languages(): readonly JudgeLanguage[] {
		const language = this.language();
		return language ? [language] : [];
	}

	/** 言語の切り替えは、この画面では使わない。 */
	selectLanguage(_id: string): void {
	}

	/** 選択欄の項目は開くたびに作られ、選んでもイベントが出ないので、項目のクリックで知る。 */
	onLanguageChange(listener: () => void): void {
		document.addEventListener("click", (event) => {
			// 選んだ値が画面に反映されてから呼ぶ
			if (event.target instanceof Element && event.target.closest(this.languageOption)) setTimeout(listener);
		}, true);
	}

	/** エディタは問題ごとに作り直されるので、ページ全体で入力を受け取る。 */
	onSourceChange(listener: () => void): void {
		for (const type of ["input", "keyup", "paste", "cut"]) {
			document.addEventListener(type, (event) => {
				if (event.target instanceof Element && event.target.closest(this.editorElement)) listener();
			}, true);
		}
	}

	onViewChange(listener: () => void): void {
		let current: readonly unknown[] = [];
		const check = (): void => {
			const next = this.viewElements();
			if (next.length === current.length && next.every((value, index) => value === current[index])) return;
			current = next;
			listener();
		};
		new MutationObserver(check).observe(document.body, {childList: true, subtree: true});
		check();
	}
}
