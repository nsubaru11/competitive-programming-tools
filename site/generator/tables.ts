import {Html} from "./html";

/** 本文にある表。 */
export type Table = {
	/** 表の前にある最後の見出しの ID。 */
	readonly headingId: string | null;
	/** 列の見出し。 */
	readonly columns: readonly string[];
	/** 行ごとの、セルの中身。 */
	readonly rows: readonly (readonly Html[])[];
};

/** タグを除いた文字。 */
export function plainText({text}: Html): string {
	return text.replace(/<[^>]+>/g, "").trim();
}

/** 変換した本文から、表を順に読む。 */
export function readTables({text}: Html): readonly Table[] {
	const tables: Table[] = [];
	let headingId: string | null = null;
	for (const [, id, content = ""] of text.matchAll(/<h[1-6]\b[^>]*?\sid="([^"]*)"|<table[^>]*>([\s\S]*?)<\/table>/g)) {
		if (id !== undefined) {
			headingId = id;
			continue;
		}
		const [head = [], ...rows] = [...content.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)]
			.map(([, row = ""]) => [...row.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map(([, cell = ""]) => new Html(cell)));
		tables.push({headingId, columns: head.map(plainText), rows});
	}
	return tables;
}
