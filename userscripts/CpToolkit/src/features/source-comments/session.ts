import {
	addSnippet,
	ALL_LANGUAGES,
	isUsed,
	removeSnippet,
	selectedSnippet,
	setAutoInsert,
	setOverride,
	type Snippet,
	type SnippetKind,
	type Snippets,
	updateSnippet,
	useSnippet,
} from "@domain/source/snippets";
import type {SnippetStore} from "@application/source/snippet-store";
import {ALL_SITES, type EditorValues, type EditorView} from "./snippet-editor";
import type {Selection} from "./snippet-list";

type SessionOptions = {
	readonly store: SnippetStore;
	readonly task: () => string;
	/** 編集欄の言語の種類。分からなければ null。 */
	readonly language: () => string | null;
	/** 内容を保存した。 */
	readonly onWrite: () => void;
	/** 表示中のページのサイト。 */
	readonly currentSite: string;
};

/** タブを開いたときに選ぶもの。今の言語で使っているものを優先する。 */
function initialSelection(snippets: Snippets, kind: SnippetKind, language: string | null, site: string, override: boolean): Selection {
	if (override) return {type: "override"};
	const items = snippets.items.filter((item) => item.kind === kind && (!item.site || item.site === site));
	// 別の言語のテンプレートを選んでおくと、そのまま挿入してしまうので、今の言語のものだけを選ぶ
	const fallback = kind === "template" && language !== null ? items.find((item) => item.language === language) : items[0];
	const item = selectedSnippet(snippets, kind, language, site) ?? fallback;
	return item ? {type: "item", id: item.id} : {type: "draft"};
}

/** 管理画面で開いているタブと選んでいる内容、それに対する保存の操作。画面は持たない。 */
export function createSnippetSession({store, task, language, onWrite, currentSite}: SessionOptions, first: SnippetKind) {
	let kind = first;
	/** 開いているサイトのタブ。 */
	let site = currentSite;
	let selection: Selection = {type: "draft"};

	const write = (change: (snippets: Snippets) => Snippets): void => {
		store.update(change);
		onWrite();
	};
	/** 追加して、追加したものを選ぶ。 */
	const add = (draft: Parameters<typeof addSnippet>[1]): void => write((snippets) => {
		const added = addSnippet(snippets, draft);
		selection = {type: "item", id: added.id};
		return added.snippets;
	});
	const currentItem = (snippets: Snippets): Snippet | undefined => {
		const current = selection;
		return current.type === "item" ? snippets.items.find((item) => item.id === current.id) : undefined;
	};
	const reset = (next: SnippetKind): void => {
		kind = next;
		const snippets = store.read();
		// この問題だけの内容は、表示中のサイトのタブだけで扱う
		const override = kind !== "template" && site === currentSite && snippets.overrides[kind][task()] !== undefined;
		selection = initialSelection(snippets, kind, language(), site, override);
	};

	return {
		get kind(): SnippetKind {
			return kind;
		},
		get site(): string {
			return site;
		},
		get selection(): Selection {
			return selection;
		},
		/** タブを開き、今の言語で使っている内容を選ぶ。 */
		showTab: reset,
		/** 同じ種類のタブを、表示中のサイトで選び直す。別のタブや問題の移動で内容が変わっていることがある。 */
		reload(): void {
			site = currentSite;
			reset(kind);
		},
		showSite(next: string): void {
			site = next;
			reset(kind);
		},
		setAutoInsert(enabled: boolean): void {
			write((snippets) => setAutoInsert(snippets, site, enabled));
		},
		select(next: Selection): void {
			selection = next;
		},
		view(snippets: Snippets): EditorView {
			const item = currentItem(snippets);
			const override = kind !== "template" && selection.type === "override" ? snippets.overrides[kind][task()] : undefined;
			const body = override ?? item;
			return {
				kind,
				type: selection.type,
				name: item?.name ?? "",
				language: item?.language ?? (kind === "template" ? language() ?? "cpp" : ALL_LANGUAGES),
				text: body?.text ?? "",
				commentOut: body?.commentOut ?? true,
				...(body?.multiline !== undefined && {multiline: body.multiline}),
				site: item ? item.site ?? ALL_SITES : site,
				used: item !== undefined && isUsed(snippets, item),
				canOverride: kind !== "template" && site === currentSite && selection.type !== "override" && snippets.overrides[kind][task()] === undefined,
			};
		},
		/** 入力欄の内容を保存する。空の新規は保存せず、false を返す。 */
		save({name, language: target, site: owner, ...body}: EditorValues): boolean {
			const slot = kind;
			const siteId = owner === ALL_SITES ? undefined : owner;
			if (slot !== "template" && selection.type === "override") {
				write((snippets) => setOverride(snippets, slot, task(), body));
				return true;
			}
			if (selection.type === "item") {
				const {id} = selection;
				write((snippets) => updateSnippet(snippets, id, {name, language: target, site: siteId, ...body}));
			} else {
				if (!body.text.trim() && !name) return false;
				add({kind, name, language: target, ...siteId && {site: siteId}, ...body});
			}
			// ほかのサイト専用にしたら、そのサイトのタブへ移って見失わないようにする
			if (siteId) site = siteId;
			return true;
		},
		use(used: boolean): void {
			const item = currentItem(store.read());
			if (item) write((snippets) => useSnippet(snippets, item.id, used));
		},
		duplicate(untitled: string): void {
			const item = currentItem(store.read());
			if (!item) return;
			const {id: _id, ...draft} = item;
			add({...draft, name: `${item.name || untitled} (2)`});
		},
		remove(): void {
			const item = currentItem(store.read());
			if (!item) return;
			write((snippets) => removeSnippet(snippets, item.id));
			reset(kind);
		},
		/** この問題だけの内容を、入力欄の内容から作る。 */
		override({name: _name, language: _language, site: _site, ...body}: EditorValues): void {
			const slot = kind;
			if (slot === "template") return;
			write((snippets) => setOverride(snippets, slot, task(), body));
			selection = {type: "override"};
		},
		revert(): void {
			const slot = kind;
			if (slot === "template") return;
			write((snippets) => setOverride(snippets, slot, task(), null));
			reset(kind);
		},
	};
}
