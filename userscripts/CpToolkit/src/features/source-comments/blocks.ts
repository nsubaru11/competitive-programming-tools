import {includesSubmissionHeader, normalizeNewlines} from "@cp-tools/shared";
import {type CommentSyntax, headerOffset, insertFooter, insertHeader, replaceBlock} from "@domain/source/comment";
import type {AffixKind} from "@domain/source/snippets";

export type Slot = AffixKind | "runner";
type Blocks = Partial<Record<Slot, string>>;

type ComposerOptions = {
	/** 先頭から置く順。 */
	readonly order: readonly Slot[];
	readonly onUnsupported: (unsupported: boolean) => void;
};

/** 一度の反映で使うコメントの書き方と、挿入する内容。null はコメントを書けない言語。 */
type Affixes = {
	readonly syntax: CommentSyntax;
	readonly render: (slot: AffixKind) => {block: string | null; variants: readonly string[]};
};

export type Composition = {
	readonly code: string;
	/** 本文を反映できた場合に呼び、挿入した部分を覚える。 */
	commit(): void;
};

type BlockComposer = {
	/** source にヘッダーとフッターを付けたコードを作る。refresh なら、前回付けた部分だけを書き直す。 */
	compose(source: string, runner: string, refresh: boolean, affixes: Affixes): Composition;
	/** 貼り付けか手動の反映をした。以後の書き直しでは、後から取れるようになった Local Runner のヘッダーも付ける。 */
	markApplied(): void;
	readonly applied: boolean;
	/** 挿入した Local Runner のヘッダー。無ければ空文字。 */
	readonly runner: string;
	/** 別の問題のエディタに移った。前の問題で入れた内容を引き継がない。 */
	reset(): void;
};

/** ヘッダーとフッターを付けたコードを作り、挿入した部分を覚えて書き直せるようにする。 */
export function createBlockComposer({order, onUnsupported}: ComposerOptions): BlockComposer {
	// 未挿入の欄はキーを持たず、設定や言語に合わせて一時的に外した欄は空文字で覚える。
	let inserted: Blocks = {};
	let previousSyntax: CommentSyntax = {};
	let applied = false;

	// 先頭・末尾で前回の内容と全文が一致した部分だけを一度外す。本文内の同じ文字列には触れない。
	const compose = (source: string, runner: string, refresh: boolean, {syntax, render}: Affixes): Composition => {
		const active = new Set<Slot>();
		const original = normalizeNewlines(source);
		// 言語の切り替えでは、空のコードに何も入れない。覚えている内容は、次に書き直すときのために残す。
		if (refresh && !original.trim()) return {code: source, commit() {}};
		let body = original;
		// 編集されて位置を見失ったブロックも、挿入したものとして覚えておく。未挿入とみなすと、次の書き直しで同じブロックを足してしまう。
		const lost: Blocks = {};
		for (const slot of order) {
			const old = inserted[slot];
			if (!refresh || old === undefined) continue;
			if (old === "") {
				active.add(slot);
				continue;
			}
			const rest = replaceBlock(body, old, "", slot === "footer", previousSyntax);
			if (rest !== null) {
				active.add(slot);
				body = rest;
			} else lost[slot] = old;
		}
		const blocks: Blocks = {};
		const variants: Partial<Record<Slot, readonly string[]>> = {};
		let unsupported = false;
		for (const slot of order) {
			// 書き直しでは、付けていた部分だけを入れ直す。Local Runner のヘッダーは、後から取れるようになれば足す
			if (refresh && !active.has(slot) && !(slot === "runner" && !inserted.runner && applied)) continue;
			let block: string | null = runner;
			if (slot !== "runner") {
				const content = render(slot);
				block = content.block;
				variants[slot] = content.variants;
			}
			if (block === null) {
				unsupported = true;
				block = refresh ? inserted[slot] ?? "" : "";
			}
			if (block || active.has(slot)) blocks[slot] = block;
		}
		// 再貼り付け・手動の再適用時や、一時的に外した欄を戻すときは、同じ位置の同じ内容を重ねない。
		for (const slot of order) {
			if (refresh && inserted[slot] !== "") continue;
			const block = blocks[slot];
			if (!block) continue;
			// フッターは、後ろに空行が足されていても同じものとみなす
			const target = slot === "footer" ? insertFooter(body, "", syntax) : body;
			let rest: string | null = null;
			for (const candidate of [block, ...variants[slot] ?? []]) {
				rest = replaceBlock(target, candidate, "", slot === "footer", syntax);
				if (rest !== null) break;
			}
			if (rest !== null) body = rest;
			else if (slot === "runner") {
				const offset = headerOffset(body, syntax);
				const header = block.trimEnd();
				if (includesSubmissionHeader(body, header, offset)) {
					const end = offset + header.length;
					body = body.slice(0, offset) + body.slice(end + (body[end] === "\n" ? 1 : 0));
				}
			}
		}
		const head = order.filter(slot => slot !== "footer").map(slot => blocks[slot] ?? "").join("");
		if (head) body = insertHeader(body, head, syntax);
		if (blocks.footer) body = insertFooter(body, blocks.footer, syntax);
		const code = body === original ? source : body;
		return {
			code, commit() {
				inserted = {...lost, ...blocks};
				previousSyntax = syntax;
				onUnsupported(unsupported);
			}
		};
	};

	return {
		compose,
		markApplied(): void {
			applied = true;
		},
		get applied(): boolean {
			return applied;
		},
		get runner(): string {
			return inserted.runner ?? "";
		},
		reset(): void {
			inserted = {};
			applied = false;
		},
	};
}
