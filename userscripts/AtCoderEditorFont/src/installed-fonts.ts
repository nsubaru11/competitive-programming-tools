/** PC にインストールされているフォントの、1つの太さ。 */
type InstalledFace = {readonly family: string; readonly style: string};

declare global {
	interface Window {
		/** Local Font Access API。Chrome と Edge にだけある。 */
		readonly queryLocalFonts?: () => Promise<readonly InstalledFace[]>;
	}
}

export type FontGroup = {readonly label: string; readonly names: readonly string[]};

/** ページの操作を止めないように、この時間（ミリ秒）ごとに休む。 */
const BUSY_LIMIT = 30;

/**
 * PC のフォントのうち、エディタの文字を描けるものの名前を、等幅かどうかで分けて並べる。
 * ブラウザを起動してから最初の1回は、フォントを1つずつ読み込むので、数秒かかる。
 */
export async function readInstalledFonts(onProgress: (ratio: number) => void): Promise<readonly FontGroup[]> {
	const faces = await window.queryLocalFonts?.() ?? [];
	const context = document.createElement("canvas").getContext("2d");
	if (!context || faces.length === 0) throw new Error("PC のフォントを読めません");

	const measure = (families: string, text: string): TextMetrics => {
		context.font = `100px ${families}`;
		return context.measureText(text);
	};
	const shape = (families: string): string => {
		const {width, actualBoundingBoxLeft, actualBoundingBoxRight, actualBoundingBoxAscent, actualBoundingBoxDescent} = measure(families, "Wあ");
		return [width, actualBoundingBoxLeft, actualBoundingBoxRight, actualBoundingBoxAscent, actualBoundingBoxDescent].join();
	};
	/**
	 * ブラウザが受け付けない名前（「Yu Gothic Bold」など）と、文字の無いフォントは、後ろの総称のフォントで描かれるので、総称だけのときと同じ形になる。
	 * 総称と同じフォントも見分けるため、2つの総称と比べる。
	 */
	const draws = (name: string): boolean =>
		["serif", "monospace"].some(generic => shape(`${CSS.escape(name)}, ${generic}`) !== shape(generic));
	/** Wingdings 2 のような記号のフォントも、英字の幅だけはそろっていることがあるので、「;」と比べる。 */
	const isMonospaced = (name: string): boolean => measure(CSS.escape(name), ";").width === measure(CSS.escape(name), "W").width;

	const monospaced: string[] = [];
	const proportional: string[] = [];
	const families = [...Map.groupBy(faces, ({family}) => family)].sort(([a], [b]) => a.localeCompare(b));
	let resumed = performance.now();
	for (const [index, [family, all]] of families.entries()) {
		if (performance.now() - resumed > BUSY_LIMIT) {
			onProgress(index / families.length);
			await new Promise(resolve => setTimeout(resolve));
			resumed = performance.now();
		}
		const styles = [...new Set(all.map(({style}) => style))].filter(style => !/italic|oblique/i.test(style)).sort();
		const weights = styles.length > 1 ? styles.filter(style => style !== "Regular") : [];
		const names = [family, ...weights.map(weight => `${family} ${weight}`)].filter(draws);
		(isMonospaced(family) ? monospaced : proportional).push(...names);
	}
	return [{label: "Monospace", names: monospaced}, {label: "Proportional", names: proportional}];
}
