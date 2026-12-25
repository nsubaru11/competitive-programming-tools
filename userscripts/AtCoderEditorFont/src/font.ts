/** Ace のエディタのうち、書体を変えるのに使う部分。 */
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

/** 書体の名前を、CSS の値にする。「M PLUS 1 Code」のような名前は、エスケープしないと無効になる。 */
const cssFamily = (name: string): string => CSS.escape(name.trim().replace(/^["']|["']$/g, ""));

/** AtCoder は、書体を !important で決めている。合字は Ace も切っているが、JetBrains Mono などの合字は no-common-ligatures では消えない。 */
const styleOf = (families: string): string => `${EDITORS} { font-family: ${families} !important; }
${EDITORS} .ace_content { font-variant-ligatures: none; }`;

/** Ace の設定の fontFamily を、AtCoder のエディタで効くようにする。設定が変わるたびに Ace が呼ぶ処理を、要素の style ではなく、<style> に書くものに替える。 */
export function enableFontFamily(editor: AceEditor, siteFont: string): void {
	const {renderer} = editor;
	const sheet = document.createElement("style");
	document.head.append(sheet);
	const {fontFamily} = renderer.$options;
	// 最後の monospace は日本語も描くので除く
	const siteFamilies = siteFont.split(",").slice(0, -1);
	fontFamily.set = (names = "") => {
		const [first = "", ...others] = names.split(",").map(cssFamily);
		const families = others.filter(family => family !== "");
		// 1つ目が空で後ろに書体があれば、英数字は元の書体のままにする
		if (first !== "") families.unshift(first);
		else if (families.length > 0) families.unshift(...siteFamilies);
		// 指定した書体に無い文字は、元の書体で表示する
		sheet.textContent = families.length === 0 ? "" : styleOf([...families, siteFont].join(", "));
		renderer.updateFontSize();
	};
	fontFamily.set(editor.getOption("fontFamily"));
	// 値は renderer にだけ入り、editor の側は undefined のままなので、undefined に戻す Reset が「変更なし」として捨てられる
	editor.$fontFamily = null;
}
