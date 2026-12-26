/** 数値と変数の強調で太字になる KaTeX のフォント。数値は立体、変数は斜体。 */
const BOLD_FACES = new Set(["KaTeX_Main normal", "KaTeX_Math italic"]);

/** 最初の配置の後にフォントが届くと、配置の計算がもう一度走るので、その前に読み始める。 */
export function preloadBoldMathFonts(): void {
	// テストの DOM には document.fonts がない
	for (const face of document.fonts ?? []) {
		const isBold = face.weight === "bold" || face.weight === "700";
		const name = `${face.family.replace(/["']/g, "")} ${face.style}`;
		// 読み込めなくても強調はできる
		if (isBold && BOLD_FACES.has(name)) void face.load().catch(() => undefined);
	}
}
