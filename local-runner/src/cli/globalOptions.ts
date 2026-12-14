/**
 * コマンドに共通するオプションの扱い。どれも `--` より後の引数には触れない。
 */

/** 値を `--name value` の形でも受け付けるオプション。各コマンドは `--name=value` の形だけを読む。 */
const VALUE_OPTIONS: ReadonlySet<string> = new Set(["--lang", "--expected-lang", "--header", "--max-lines", "--time-limit", "--gen", "--count", "--seed"]);

/** `--` より前の引数の数。 */
function optionCount(args: readonly string[]): number {
	const end = args.indexOf("--");
	return end === -1 ? args.length : end;
}

/** --no-color を取り除き、指定されていたかを返す。 */
export function extractNoColor(args: readonly string[]): { args: string[]; noColor: boolean } {
	const count = optionCount(args);
	const rest = args.filter((arg, index) => index >= count || arg !== "--no-color");
	return {args: rest, noColor: rest.length !== args.length};
}

export function hasHelpFlag(args: readonly string[]): boolean {
	return args.slice(0, optionCount(args)).some((arg) => arg === "-h" || arg === "--help");
}

/** `--lang pypy` を `--lang=pypy` にまとめる。値が無ければ `--lang=` にして、コマンドの側でエラーにする。 */
export function joinOptionValues(args: readonly string[]): string[] {
	const count = optionCount(args);
	const joined: string[] = [];
	for (let index = 0; index < args.length; index++) {
		const arg = args[index]!;
		if (index >= count || !VALUE_OPTIONS.has(arg)) {
			joined.push(arg);
			continue;
		}
		const value = args[index + 1];
		const hasValue = value !== undefined && !value.startsWith("-");
		joined.push(`${arg}=${hasValue ? value : ""}`);
		if (hasValue) index++;
	}
	return joined;
}
