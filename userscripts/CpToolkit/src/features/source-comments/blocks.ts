import {includesSubmissionHeader, normalizeNewlines} from "@atcoder-tools/shared";
import {type CommentSyntax, headerOffset, insertFooter, insertHeader, replaceBlock} from "@domain/source/comment";
import type {AffixKind} from "@domain/source/snippets";

export type Slot = AffixKind | "runner";
type Blocks = Partial<Record<Slot, string>>;

type ComposerOptions = {
	/** 先頭から置く順。 */
	readonly order: readonly Slot[];
	/** 付ける内容。コメントを書けない言語なら null。 */
	readonly render: (slot: AffixKind) => string | null;
	/** 同じ内容を、ほかの形式で書いたもの。 */
	readonly variants: (slot: AffixKind) => readonly string[];
	readonly syntaxOf: () => CommentSyntax | null;
	readonly onUnsupported: (unsupported: boolean) => void;
};

export type Composition = {
	readonly code: string;
	/** 本文を反映できた場合に呼び、挿入した部分を覚える。 */
	commit(): void;
};

/** ヘッダーとフッターを付けたコードを作り、挿入した部分を覚えて書き直せるようにする。 */
export function createBlockComposer({order, render, variants, syntaxOf, onUnsupported}: ComposerOptions) {
	let inserted: Blocks = {};
	let previousSyntax: CommentSyntax = {};
	let applied = false;

	// 先頭・末尾で前回の内容と全文が一致した部分だけを一度外す。本文内の同じ文字列には触れない。
	const compose = (source: string, runner: string, refresh: boolean): Composition => {
		const syntax = syntaxOf() ?? {};
		const active = new Set<Slot>();
		const original = normalizeNewlines(source);
		// 言語の切り替えでは、空のコードに何も入れない。覚えている内容は、次に書き直すときのために残す。
		if (refresh && !original.trim()) return {code: source, commit() {}};
		let body = original;
		// 編集されて位置を見失ったブロックも、挿入したものとして覚えておく。未挿入とみなすと、次の書き直しで同じブロックを足してしまう。
		const lost: Blocks = {};
		for (const slot of order) {
			const old = inserted[slot];
			if (!refresh || !old) continue;
			const rest = replaceBlock(body, old, "", slot === "footer", previousSyntax);
			if (rest !== null) {
				active.add(slot);
				body = rest;
			} else lost[slot] = old;
		}
		const blocks: Blocks = {};
		let unsupported = false;
		for (const slot of order) {
			// 書き直しでは、付けていた部分だけを入れ直す。Local Runner のヘッダーは、後から取れるようになれば足す
			if (refresh && !active.has(slot) && !(slot === "runner" && !inserted.runner && applied)) continue;
			let block = slot === "runner" ? runner : render(slot);
			if (block === null) {
				unsupported = true;
				block = refresh ? inserted[slot] ?? "" : "";
			}
			if (!block) continue;
			blocks[slot] = block;
		}
		// 再貼り付け・手動の再適用時には、すでに正しい位置にある同じブロックを取り込む。
		for (const slot of refresh ? [] : order) {
			const block = blocks[slot];
			if (!block) continue;
			// フッターは、後ろに空行が足されていても同じものとみなす
			const target = slot === "footer" ? insertFooter(body, "", syntax) : body;
			let rest: string | null = null;
			for (const candidate of [block, ...slot === "runner" ? [] : variants(slot)]) {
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
		const head = order.filter((slot) => slot !== "footer").map((slot) => blocks[slot] ?? "").join("");
		if (head) body = insertHeader(body, head, syntax);
		if (blocks.footer) body = insertFooter(body, blocks.footer, syntax);
		const code = body === original ? source : body;
		return {code, commit() {
			inserted = {...lost, ...blocks};
			previousSyntax = syntax;
			onUnsupported(unsupported);
		}};
	};

	return {
		compose,
		/** 貼り付けか手動の反映をした。以後の書き直しでは、後から登録した内容も付ける。 */
		markApplied(): void {
			applied = true;
		},
		get applied(): boolean {
			return applied;
		},
		get runner(): string {
			return inserted.runner ?? "";
		},
		/** 別の問題のエディタに移った。前の問題で入れた内容を引き継がない。 */
		reset(): void {
			inserted = {};
			applied = false;
		},
	};
}
