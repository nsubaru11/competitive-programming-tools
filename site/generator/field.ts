import {isPlainObject} from "@cp-tools/shared";

/** 設定の中の1か所。形が違えば、場所を示すエラーにする。 */
export class Field {
	readonly #value: unknown;
	readonly #where: string;

	constructor(value: unknown, where: string) {
		this.#value = value;
		this.#where = where;
	}

	text(): string {
		return typeof this.#value === "string" && this.#value !== "" ? this.#value : this.fail("must be a non-empty string");
	}

	list(): readonly Field[] {
		if (!Array.isArray(this.#value)) return this.fail("must be a list");
		return this.#value.map((value, i) => new Field(value, `${this.#where}[${i}]`));
	}

	texts(): readonly string[] {
		return this.list().map(field => field.text());
	}

	/** 書き間違いを見逃さないように、足りない項目だけでなく、知らない項目もエラーにする。 */
	object<K extends string, O extends string = never>(required: readonly K[], optional: readonly O[] = []): Record<K, Field> & Record<O, Field | null> {
		const value = this.#value;
		if (!isPlainObject(value)) return this.fail("must be a map");
		const unknown = Object.keys(value).filter(key => ![...required, ...optional].some(known => known === key));
		if (unknown.length > 0) this.fail(`has unknown keys: ${unknown.join(", ")}`);
		return Object.fromEntries([
			...required.map(key => [key, new Field(value[key], `${this.#where}.${key}`)]),
			...optional.map(key => [key, key in value ? new Field(value[key], `${this.#where}.${key}`) : null]),
		]) as Record<K, Field> & Record<O, Field | null>;
	}

	fail(message: string): never {
		throw new Error(`${this.#where} ${message}`);
	}
}
