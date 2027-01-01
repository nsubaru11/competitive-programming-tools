import {isArrayOf, isObjectOf, isString} from "@domain/validation/guards";
import {type KeyValueStore, readStored} from "@application/ports/key-value-store";

type SavedCode = {
	readonly path: string;
	readonly code: string;
};

const SAVED_CODE_KEY = "easy-test:saved-code";
const originOf = (path: string): string => new URL(path, location.href).origin;
const isSavedCodes = isArrayOf(isObjectOf<SavedCode>({path: isString, code: isString}));

/** 実行したコードを問題ごとに記憶する。上限はサイトごとに数え、古いものから超えた分を捨てる。 */
export class SavedCodes {
	private readonly state: KeyValueStore;
	private readonly limit: number;

	constructor(state: KeyValueStore, limit: number) {
		this.state = state;
		this.limit = limit;
	}

	save(path: string, code: string): void {
		const codes = [...this.list().filter(saved => saved.path !== path), {path, code}];
		// 保存先は全サイトで共通なので、ほかのサイトのコードは数えずに残す
		const site = originOf(path);
		const own = codes.filter(saved => originOf(saved.path) === site);
		const dropped = new Set(own.slice(0, Math.max(0, own.length - this.limit)));
		this.state.set(SAVED_CODE_KEY, codes.filter(saved => !dropped.has(saved)));
	}

	find(path: string): string | null {
		return this.list().find(saved => saved.path === path)?.code ?? null;
	}

	private list(): readonly SavedCode[] {
		return readStored(this.state, SAVED_CODE_KEY, isSavedCodes, []);
	}
}
