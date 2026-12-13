import {type Guard, isArrayOf, isObjectOf, isRecordOf, isString} from "@domain/validation/guards";
import {
	type AffixKind,
	EMPTY_SNIPPETS,
	isSnippetBody,
	isSnippets,
	type LegacySlot,
	migrateSnippets,
	type SnippetBody,
	type Snippets,
} from "@domain/source/snippets";
import {type KeyValueStore, readStored} from "@application/ports/key-value-store";

const STORAGE_KEY = "source-comments:snippets";

const isPreset: Guard<SnippetBody & {readonly name: string}> = (value): value is SnippetBody & {readonly name: string} => {
	return isSnippetBody(value) && isObjectOf<{name: string}>({name: isString})(value);
};

/** テンプレート、ヘッダー、フッターの保存。他のタブの変更を消さないよう、書くたびに読み直す。 */
export class SnippetStore {
	private readonly state: KeyValueStore;

	constructor(state: KeyValueStore) {
		this.state = state;
	}

	/** 今の形式の保存が無ければ、3.5 までの内容を引き継いで返す。保存は次に書くときに行う。 */
	read(): Snippets {
		const stored = this.state.get(STORAGE_KEY);
		if (isSnippets(stored)) return stored;
		return migrateSnippets({header: this.legacy("header"), footer: this.legacy("footer")});
	}

	write(snippets: Snippets): void {
		this.state.set(STORAGE_KEY, snippets);
	}

	update(change: (snippets: Snippets) => Snippets): Snippets {
		const next = change(this.read());
		this.write(next);
		return next;
	}

	/** バックアップに入れる内容。何も登録していなければ undefined。 */
	exportData(): Snippets | undefined {
		const snippets = this.read();
		return JSON.stringify(snippets) === JSON.stringify(EMPTY_SNIPPETS) ? undefined : snippets;
	}

	/** バックアップの内容を読み込む。形が違えば何もしない。 */
	importData(data: unknown): void {
		if (isSnippets(data)) this.write(data);
	}

	private legacy(kind: AffixKind): LegacySlot {
		const key = (name: string): string => `source-comments:${kind}:${name}`;
		return {
			last: readStored<SnippetBody | null>(this.state, key("last"), isSnippetBody, null),
			presets: readStored(this.state, key("presets"), isArrayOf(isPreset), []),
			tasks: readStored(this.state, key("tasks"), isRecordOf(isSnippetBody), {}),
		};
	}
}
