/** 端末に入っている書体の、1つの太さ。 */
type InstalledFace = {readonly family: string; readonly style: string};

declare global {
	interface Window {
		/** Local Font Access API。Chrome と Edge にだけある。 */
		readonly queryLocalFonts?: () => Promise<readonly InstalledFace[]>;
	}
}

export type InstalledFonts = {readonly monospaced: readonly string[]; readonly japanese: readonly string[]};

/** 端末の書体のうち、エディタで使えるものの名前を並べる。Ace は、等幅の書体でないとカーソルの位置がずれる。 */
export async function readInstalledFonts(): Promise<InstalledFonts> {
	const faces = await window.queryLocalFonts?.() ?? [];
	const context = document.createElement("canvas").getContext("2d");
	if (!context || faces.length === 0) throw new Error("端末の書体を読めません");

	const measure = (families: string, text: string): TextMetrics => {
		context.font = `100px ${families}`;
		return context.measureText(text);
	};
	const shape = (families: string, text: string): string => {
		const {width, actualBoundingBoxLeft, actualBoundingBoxRight, actualBoundingBoxAscent, actualBoundingBoxDescent} = measure(families, text);
		return [width, actualBoundingBoxLeft, actualBoundingBoxRight, actualBoundingBoxAscent, actualBoundingBoxDescent].join();
	};
	/** 書体に無い文字は、後ろの総称の書体で描かれるので、総称だけのときと同じ形になる。総称と同じ書体も見分けるため、2つの総称と比べる。 */
	const draws = (name: string, text: string): boolean =>
		["serif", "monospace"].some(generic => shape(`${CSS.escape(name)}, ${generic}`, text) !== shape(generic, text));
	/** Wingdings 2 のような記号の書体も、英字の幅だけはそろっていることがあるので、「;」と比べる。 */
	const isMonospaced = (name: string): boolean => measure(CSS.escape(name), ";").width === measure(CSS.escape(name), "W").width;

	const families = [...Map.groupBy(faces, ({family}) => family)].map(([family, all]) => {
		const styles = [...new Set(all.map(({style}) => style))].filter(style => !/italic|oblique/i.test(style));
		return {family, styles: styles.length > 1 ? styles.filter(style => style !== "Regular") : []};
	});
	/** 「Yu Gothic Medium」のような太さの付いた名前は、ブラウザが書体の名前として受け付けるものだけを入れる。 */
	const namesFor = (text: string, accepts = (_name: string) => true): readonly string[] =>
		families.filter(({family}) => draws(family, text) && accepts(family))
			.flatMap(({family, styles}) => [family, ...styles.map(style => `${family} ${style}`).filter(name => draws(name, text))])
			.sort((a, b) => a.localeCompare(b));
	return {monospaced: namesFor(";W", isMonospaced), japanese: namesFor("あ")};
}
