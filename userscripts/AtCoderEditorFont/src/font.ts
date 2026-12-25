/** Ace のエディタのうち、フォントを変えるのに使う部分。 */
export type AceEditor = {
	$fontFamily?: null;
	readonly renderer: {
		readonly $options: {readonly fontFamily: {set: (names?: string) => void}};
		updateFontSize(): void;
	};
	getOption(name: "fontFamily"): string | undefined;
	setOption(name: "fontFamily", names: string): void;
};

/** 補完の候補も、別の Ace のエディタとして出る。 */
const EDITORS = ".ace_editor:is(#editor, #submission-code, .ace_autocomplete)";

/** 「,」で区切ったフォントの名前を、CSS の値にする。「M PLUS 1 Code」のような名前は、エスケープしないと無効になる。 */
const cssFamilies = (names: string): readonly string[] =>
	names.split(",").map(name => name.trim().replace(/^["']|["']$/g, "")).filter(name => name !== "").map(name => CSS.escape(name));

/** AtCoder は、フォントを !important で決めている。リガチャは Ace も切っているが、JetBrains Mono などのリガチャは no-common-ligatures では消えない。 */
const styleOf = (families: string): string => `${EDITORS} { font-family: ${families} !important; }
${EDITORS} .ace_content { font-variant-ligatures: none; }`;

/** Ace の設定の fontFamily を、AtCoder のエディタで効くようにする。設定が変わるたびに Ace が呼ぶ処理を、要素の style ではなく、<style> に書くものに替える。 */
export function enableFontFamily(editor: AceEditor, siteFont: string): void {
	const {renderer} = editor;
	const sheet = document.createElement("style");
	document.head.append(sheet);
	const {fontFamily} = renderer.$options;
	fontFamily.set = (names = "") => {
		const families = cssFamilies(names);
		// 指定したフォントに無い文字は、元のフォントで表示する
		sheet.textContent = families.length === 0 ? "" : styleOf([...families, siteFont].join(", "));
		renderer.updateFontSize();
	};
	fontFamily.set(editor.getOption("fontFamily"));
	// 値は renderer にだけ入り、editor の側は undefined のままなので、undefined に戻す Reset が「変更なし」として捨てられる
	editor.$fontFamily = null;
}
