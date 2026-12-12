import type {JudgeLanguage, TestCase} from "@domain/execution/result";

export type SampleCase = TestCase & {
	/** Run ボタンを置く要素。問題文が複数の言語で並ぶサイトでは、言語ごとに1つずつ持つ。ページの外から取得したサンプルでは空。 */
	readonly anchors: readonly object[];
};

/** 画面にある入出力例の1つ。見出し(heading)と内容の pre(block)は、要素を型に出さない。 */
export type SampleBlockRef = {
	readonly heading: object;
	readonly block: object;
	readonly part: "input" | "output";
	/** block の文字をそのまま読むと改行が失われるサイトは、写す内容をここで作る。 */
	readonly read?: () => string;
	/** サイトのコピーが末尾に改行を足すときは true。写す内容を同じにする。 */
	readonly newlineAtEnd?: boolean;
};

/** サイトの言語の選択欄。言語のボタンが使う。 */
export type LanguagePicker = {
	/** ボタンの列を置く基準の要素。画面が作り直されると別の要素になる。 */
	readonly anchor: object;
	/** true なら基準の要素の中の末尾に、なければ直後に置く。 */
	readonly inside?: boolean;
	languages(): readonly {readonly id: string; readonly label: string}[];
	selectedId(): string | null;
	select(id: string): void;
};

export type JudgeMounts = {
	readonly testButtons: object | null;
	readonly results: object | null;
};

/** EasyTest が必要とする、サイトごとの操作。 */
export interface JudgeSite {
	readonly id: string;
	readonly mounts: JudgeMounts;
	/** Run ボタンを、見出しの後ろの行ではなく見出しの中に置くサイト。 */
	readonly buttonsInHeading?: boolean;

	taskUri(): string;

	languages(): readonly JudgeLanguage[];

	language(): JudgeLanguage | null;

	selectLanguage(id: string): void;

	onLanguageChange(listener: () => void): void;

	onSourceChange(listener: () => void): void;

	/** ページを読み込み直さずに問題が切り替わるサイトだけが持つ。問題の画面が現れたり変わったりしたら listener を呼ぶ。 */
	onViewChange?(listener: () => void): void;

	/** 自分で足した入力欄に、何の欄かを書く。 */
	labelSourceInput?(label: string): void;

	sourceCode(): string;

	setSourceCode(code: string): void;

	submit(): void;

	samples(): Promise<readonly SampleCase[]>;
}
