import {
	addSnippet,
	ALL_LANGUAGES,
	isUsed,
	removeSnippet,
	sameSnippet,
	selectedSnippet,
	setAutoInsert,
	setOverride,
	type Snippet,
	type SnippetDraft,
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
	readonly onWrite: (snippets: Snippets) => void;
	/** 表示中のページのサイト。 */
	readonly currentSite: string;
};

/** タブを開いたときに選ぶもの。今の言語で使っているものを優先する。 */
function initialSelection(snippets: Snippets, kind: SnippetKind, language: string | null, site: string, override: boolean): Selection {
	if (override) return {type: "override"};
	const items = snippets.items.filter(item => item.kind === kind && (!item.site || item.site === site));
	// 別の言語のテンプレートを選んでおくと、そのまま挿入してしまうので、今の言語のものだけを選ぶ
	const fallback = kind === "template" && language !== null ? items.find(item => item.language === language) : items[0];
	const item = selectedSnippet(snippets, kind, language, site) ?? fallback;
	return item ? {type: "item", id: item.id} : {type: "draft"};
}

type SnippetSession = {
	readonly kind: SnippetKind;
	/** 開いているサイトのタブ。 */
	readonly site: string;
	readonly selection: Selection;
	/** タブを開き、今の言語で使っている内容を選ぶ。 */
	showTab(next: SnippetKind, snippets?: Snippets): Snippets;
	/** 同じ種類のタブを、表示中のサイトで選び直す。別のタブや問題の移動で内容が変わっていることがある。 */
	reload(): Snippets;
	showSite(next: string, snippets?: Snippets): Snippets;
	setAutoInsert(enabled: boolean): void;
	select(next: Selection): void;
	endEdit(): void;
	/** 選んでいる内容を、入力欄に出す形にする。 */
	view(snippets: Snippets): EditorView;
	/** 入力欄の内容を保存する。別タブの変更と競合したら、入力中の内容を別に残す。 */
	save(values: EditorValues): {snippets: Snippets; conflict: boolean} | null;
	use(used: boolean): Snippets;
	duplicate(untitled: string): Snippets;
	remove(): Snippets;
	/** この問題だけの内容を、入力欄の内容から作る。 */
	override(values: EditorValues): Snippets;
	revert(): Snippets;
};

/** 管理画面で開いているタブと選んでいる内容、それに対する保存の操作。画面は持たない。 */
export function createSnippetSession({store, task, language, onWrite, currentSite}: SessionOptions, first: SnippetKind): SnippetSession {
	let kind = first;
	/** 開いているサイトのタブ。 */
	let site = currentSite;
	let selection: Selection = {type: "draft"};
	/** 入力欄に読み込んだ時点の内容。別タブで削除・変更された項目には書き戻さない。 */
	let displayed: Snippet | undefined;

	const write = (change: (snippets: Snippets) => Snippets): Snippets => {
		const next = store.update(change);
		onWrite(next);
		return next;
	};
	/** 追加して、追加したものを選ぶ。 */
	const add = (snippets: Snippets, draft: SnippetDraft, selectIfVacant = true): Snippets => {
		const id = crypto.randomUUID();
		selection = {type: "item", id};
		return addSnippet(snippets, {...draft, id}, selectIfVacant);
	};
	const currentItem = (snippets: Snippets): Snippet | undefined => {
		const current = selection;
		return current.type === "item" ? snippets.items.find(item => item.id === current.id) : undefined;
	};
	const reset = (next: SnippetKind, snippets = store.read()): Snippets => {
		kind = next;
		// この問題だけの内容は、表示中のサイトのタブだけで扱う
		const override = kind !== "template" && site === currentSite && snippets.overrides[kind][task()] !== undefined;
		selection = initialSelection(snippets, kind, language(), site, override);
		return snippets;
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
		showTab: reset,
		reload(): Snippets {
			site = currentSite;
			return reset(kind);
		},
		showSite(next: string, snippets?: Snippets): Snippets {
			site = next;
			return reset(kind, snippets);
		},
		setAutoInsert(enabled: boolean): void {
			write(snippets => setAutoInsert(snippets, site, enabled));
		},
		select(next: Selection): void {
			selection = next;
		},
		endEdit(): void {
			displayed = undefined;
		},
		view(snippets: Snippets): EditorView {
			const item = currentItem(snippets);
			displayed = item;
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
		save({name, language: target, site: owner, ...body}: EditorValues): {snippets: Snippets; conflict: boolean} | null {
			const slot = kind;
			const siteId = owner === ALL_SITES ? undefined : owner;
			if (slot !== "template" && selection.type === "override") {
				return {snippets: write(snippets => setOverride(snippets, slot, task(), body)), conflict: false};
			}
			if (selection.type === "draft" && !body.text.trim() && !name) return null;
			let conflict = false;
			const saved = write(snippets => {
				if (selection.type === "item") {
					const current = currentItem(snippets);
					if (current && displayed && sameSnippet(current, displayed)) {
						return updateSnippet(snippets, current.id, {name, language: target, site: siteId, ...body});
					}
					conflict = true;
				}
				return add(snippets, {kind, name, language: target, ...siteId && {site: siteId}, ...body}, !conflict);
			});
			// ほかのサイト専用にしたら、そのサイトのタブへ移って見失わないようにする
			if (siteId) site = siteId;
			return {snippets: saved, conflict};
		},
		use(used: boolean): Snippets {
			const current = selection;
			return write(snippets => current.type === "item" ? useSnippet(snippets, current.id, used) : snippets);
		},
		duplicate(untitled: string): Snippets {
			return write(snippets => {
				const item = currentItem(snippets);
				if (!item) return snippets;
				const {id: _id, ...draft} = item;
				return add(snippets, {...draft, name: `${item.name || untitled} (2)`});
			});
		},
		remove(): Snippets {
			const current = selection;
			return reset(kind, write(snippets => current.type === "item" ? removeSnippet(snippets, current.id) : snippets));
		},
		override({name: _name, language: _language, site: _site, ...body}: EditorValues): Snippets {
			const slot = kind;
			if (slot === "template") return store.read();
			selection = {type: "override"};
			return write(snippets => setOverride(snippets, slot, task(), body));
		},
		revert(): Snippets {
			const slot = kind;
			if (slot === "template") return store.read();
			return reset(kind, write(snippets => setOverride(snippets, slot, task(), null)));
		},
	};
}
