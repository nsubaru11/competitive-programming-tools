import {type Guard, isArrayOf, isBoolean, isObjectOf, isOptional, isRecordOf, isString} from "@domain/validation/guards";

/** ヘッダーとフッターは貼り付けに自動で付け、テンプレートは書き始めるコードとして挿入する。 */
export type AffixKind = "header" | "footer";
export type SnippetKind = "template" | AffixKind;

export const SNIPPET_KINDS: readonly SnippetKind[] = ["template", "header", "footer"];
/** 言語を限らない内容の language。テンプレートには使わない。 */
export const ALL_LANGUAGES = "all";

export type SnippetBody = {
	readonly text: string;
	readonly commentOut: boolean;
	/** 全体をまとめてコメントするか。省略すると行ごとに書く。 */
	readonly multiline?: boolean;
};

export type SnippetDraft = SnippetBody & {
	readonly kind: SnippetKind;
	/** 空なら、画面で既定の名前を表示する。 */
	readonly name: string;
	/** 言語の種類(languages.yaml の id)か {@link ALL_LANGUAGES}。 */
	readonly language: string;
	/** 使うサイトの ID。省略すると、すべてのサイトで使う。 */
	readonly site?: string;
};

export type Snippet = SnippetDraft & {readonly id: string};

export type Snippets = {
	readonly items: readonly Snippet[];
	/** 種類と言語(サイト専用なら サイト:言語)ごとの、使っている内容の id。 */
	readonly selected: Readonly<Record<SnippetKind, Readonly<Record<string, string>>>>;
	/** この問題だけの内容。共通の内容より優先する。 */
	readonly overrides: Readonly<Record<AffixKind, Readonly<Record<string, SnippetBody>>>>;
	/** テンプレートを自動で挿入するサイトの ID。 */
	readonly autoInsert?: readonly string[];
};

/** 3.5 までの保存形式。ヘッダーとフッターを別々に持つ。 */
export type LegacySlot = {
	readonly last: SnippetBody | null;
	readonly presets: ReadonlyArray<SnippetBody & {readonly name: string}>;
	readonly tasks: Readonly<Record<string, SnippetBody>>;
};

const isKind: Guard<SnippetKind> = (value): value is SnippetKind => SNIPPET_KINDS.some((kind) => kind === value);

export const isSnippetBody: Guard<SnippetBody> = isObjectOf<SnippetBody>({
	text: isString,
	commentOut: isBoolean,
	multiline: isOptional(isBoolean),
});

const isSnippet: Guard<Snippet> = isObjectOf<Snippet>({
	id: isString,
	kind: isKind,
	name: isString,
	language: isString,
	site: isOptional(isString),
	text: isString,
	commentOut: isBoolean,
	multiline: isOptional(isBoolean),
});

export const isSnippets: Guard<Snippets> = isObjectOf<Snippets>({
	items: isArrayOf(isSnippet),
	selected: isObjectOf<Snippets["selected"]>({
		template: isRecordOf(isString),
		header: isRecordOf(isString),
		footer: isRecordOf(isString),
	}),
	overrides: isObjectOf<Snippets["overrides"]>({header: isRecordOf(isSnippetBody), footer: isRecordOf(isSnippetBody)}),
	autoInsert: isOptional(isArrayOf(isString)),
});

export const EMPTY_SNIPPETS: Snippets = {
	items: [],
	selected: {template: {}, header: {}, footer: {}},
	overrides: {header: {}, footer: {}},
};

/** 使う内容を選ぶ単位。サイト専用の内容は、共通の内容とは別に選ぶ。 */
function slotKey({site, language}: Pick<SnippetDraft, "site" | "language">): string {
	return site ? `${site}:${language}` : language;
}

/** そのサイトと言語で使う内容。サイト専用を共通より、言語ごとの指定をすべての言語向けより優先する。 */
export function selectedSnippetId({selected}: Snippets, kind: SnippetKind, language: string | null, site: string | null): string | undefined {
	const ids = selected[kind];
	const target = language ?? ALL_LANGUAGES;
	if (site !== null) {
		const local = ids[slotKey({site, language: target})] ?? ids[slotKey({site, language: ALL_LANGUAGES})];
		if (local !== undefined) return local;
	}
	return ids[target] ?? ids[ALL_LANGUAGES];
}

export function selectedSnippet(snippets: Snippets, kind: SnippetKind, language: string | null, site: string | null = null): Snippet | null {
	const id = selectedSnippetId(snippets, kind, language, site);
	if (id === undefined) return null;
	return snippets.items.find((item) => item.id === id && item.kind === kind) ?? null;
}

/** 問題に付けるヘッダーかフッター。この問題だけの内容があれば、それを使う。 */
export function effectiveAffix(snippets: Snippets, kind: AffixKind, task: string, language: string | null, site: string | null = null): SnippetBody | null {
	return snippets.overrides[kind][task] ?? selectedSnippet(snippets, kind, language, site);
}

export function isUsed({selected}: Snippets, item: Snippet): boolean {
	return selected[item.kind][slotKey(item)] === item.id;
}

export function isAutoInsert({autoInsert}: Snippets, site: string): boolean {
	return autoInsert?.includes(site) === true;
}

export function setAutoInsert(snippets: Snippets, site: string, enabled: boolean): Snippets {
	const {autoInsert = [], ...rest} = snippets;
	const others = autoInsert.filter((id) => id !== site);
	const next = enabled ? [...others, site] : others;
	return next.length > 0 ? {...rest, autoInsert: next} : rest;
}

/** 使う内容を切り替える。同じ種類、サイト、言語では1つだけを使う。 */
export function useSnippet(snippets: Snippets, id: string, used: boolean): Snippets {
	const item = snippets.items.find((candidate) => candidate.id === id);
	if (!item || used === isUsed(snippets, item)) return snippets;
	const {[slotKey(item)]: _previous, ...others} = snippets.selected[item.kind];
	const next = used ? {...others, [slotKey(item)]: id} : others;
	return {...snippets, selected: {...snippets.selected, [item.kind]: next}};
}

/** 同じ種類と言語で使っている内容が無ければ、追加したものを使う。競合時に残す控えは選ばない。 */
export function addSnippet(snippets: Snippets, item: Snippet, selectIfVacant = true): Snippets {
	const added = {...snippets, items: [...snippets.items, item]};
	const vacant = added.selected[item.kind][slotKey(item)] === undefined;
	return selectIfVacant && vacant ? useSnippet(added, item.id, true) : added;
}

/** 変える項目。site に undefined を指定すると、すべてのサイトで使う内容にする。 */
type SnippetPatch = Partial<Omit<SnippetDraft, "kind" | "site">> & {readonly site?: string | undefined};

export function updateSnippet(snippets: Snippets, id: string, patch: SnippetPatch): Snippets {
	const current = snippets.items.find((item) => item.id === id);
	if (!current) return snippets;
	const {site, ...fields} = {...current, ...patch};
	const target: Snippet = site ? {...fields, site} : fields;
	const moved = slotKey(target) !== slotKey(current);
	const wasUsed = isUsed(snippets, current);
	// 言語やサイトを変えるときは、前の指定を外してから付け直す
	const base = moved ? useSnippet(snippets, id, false) : snippets;
	const updated = {...base, items: base.items.map((item) => (item.id === id ? target : item))};
	if (!moved) return updated;
	const vacant = updated.selected[current.kind][slotKey(target)] === undefined;
	return wasUsed && vacant ? useSnippet(updated, id, true) : updated;
}

export function removeSnippet(snippets: Snippets, id: string): Snippets {
	const without = useSnippet(snippets, id, false);
	return {...without, items: without.items.filter((item) => item.id !== id)};
}

/** この問題だけの内容を保存する。null なら消して、共通の内容に戻す。 */
export function setOverride(snippets: Snippets, kind: AffixKind, task: string, body: SnippetBody | null): Snippets {
	const {[task]: _previous, ...others} = snippets.overrides[kind];
	const next = body === null ? others : {...others, [task]: body};
	return {...snippets, overrides: {...snippets.overrides, [kind]: next}};
}

function bodyOf({text, commentOut, multiline}: SnippetBody): SnippetBody {
	return {text, commentOut, ...(multiline !== undefined && {multiline})};
}

function sameBody(a: SnippetBody, b: SnippetBody): boolean {
	return a.text === b.text && a.commentOut === b.commentOut && a.multiline === b.multiline;
}

/** 保存先が、編集を始めたときと同じ内容か。使用中かどうかは本文の保存に影響しない。 */
export function sameSnippet(a: Snippet, b: Snippet): boolean {
	return a.id === b.id && a.kind === b.kind && a.name === b.name && a.language === b.language && a.site === b.site && sameBody(a, b);
}

/** 3.5 までの Codeforces の問題ページの URL は、末尾に問題の記号が重なっている(…/problem/A#A)ので除く。 */
function withoutRepeatedHash(task: string): string {
	return task.replace(/(\/problem(?:\/\d+)?\/([^/#?]+))#\2$/, "$1");
}

/**
 * 3.5 までの内容を引き継ぐ。名前を付けて保存したものと前回の内容を一覧にし、前回の内容を使う。
 * 前回の内容が保存したものと同じなら、二重に作らない。
 */
export function migrateSnippets(legacy: Readonly<Record<AffixKind, LegacySlot>>): Snippets {
	let snippets = EMPTY_SNIPPETS;
	// 初回保存までは読み直すたびに移行するので、同じ内容に同じ ID を割り当てる。
	const addLegacy = (draft: SnippetDraft): string => {
		const id = String(snippets.items.length + 1);
		snippets = addSnippet(snippets, {...draft, id});
		return id;
	};
	for (const kind of ["header", "footer"] as const) {
		const {last, presets, tasks} = legacy[kind];
		const current = last?.text.trim() ? last : null;
		let used: string | null = null;
		for (const preset of presets) {
			const id = addLegacy({...bodyOf(preset), kind, name: preset.name, language: ALL_LANGUAGES});
			if (current && sameBody(preset, current)) used ??= id;
		}
		if (current && used === null) {
			used = addLegacy({...bodyOf(current), kind, name: "", language: ALL_LANGUAGES});
		}
		// 追加した順で先頭が使われるので、前回の内容に合わせ直す。前回が空なら何も使わない
		const selected: Readonly<Record<string, string>> = used === null ? {} : {[ALL_LANGUAGES]: used};
		snippets = {...snippets, selected: {...snippets.selected, [kind]: selected}};
		for (const [task, body] of Object.entries(tasks)) snippets = setOverride(snippets, kind, withoutRepeatedHash(task), bodyOf(body));
	}
	return snippets;
}
