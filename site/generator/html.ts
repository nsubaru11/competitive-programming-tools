/** エスケープを済ませた HTML。文字列と取り違えて二重にエスケープしないように、型を分ける。 */
export class Html {
	readonly text: string;

	constructor(text: string) {
		this.text = text;
	}
}

type Value = Html | string | number | null | readonly Value[];

function render(value: Value | undefined): string {
	if (value === null || value === undefined) return "";
	if (value instanceof Html) return value.text;
	return typeof value === "object" ? value.map(render).join("") : Bun.escapeHTML(value);
}

/** HTML のテンプレート。差し込む文字列はエスケープし、null は何も出さない。 */
export function html(strings: TemplateStringsArray, ...values: readonly Value[]): Html {
	return new Html(strings.map((part, i) => part + render(values[i])).join(""));
}
