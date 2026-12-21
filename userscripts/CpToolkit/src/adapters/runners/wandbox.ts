import {languageCatalog, runnerCatalog} from "@catalog/tables";
import {resolveFamily} from "@domain/execution/language";
import type {JudgeLanguage, RunOptions, RunResult} from "@domain/execution/result";
import {withoutPublicTypes} from "@domain/source/java-public";
import {type Guard, isArrayOf, isNumber, isObjectOf, isString} from "@domain/validation/guards";
import type {CodeRunner, RunnerProvider} from "@application/execution/runner-catalog";
import {type KeyValueStore, readStored} from "@application/ports/key-value-store";
import type {HttpClient} from "@application/ports/services";
import {usesBoost} from "@domain/execution/cpp-libraries";
import {collectAclFiles} from "./cpp-libraries";

type WandboxCompiler = {
	readonly name: string;
	readonly language: string;
	readonly version: string;
	readonly switches: ReadonlyArray<{readonly name?: string; readonly "display-name"?: string}>;
};

type WandboxResponse = {
	status: number | string;
	signal?: string;
	compiler_output?: string;
	compiler_error?: string;
	program_output?: string;
	program_error?: string;
};

type CompilerCache = {
	readonly compilers: readonly WandboxCompiler[];
	readonly fetchedAt: number;
};

type CompilerSwitches = WandboxCompiler["switches"];

const isSwitches: Guard<CompilerSwitches> = (value): value is CompilerSwitches => Array.isArray(value);
const isCompilerCache = isObjectOf<CompilerCache>({
	compilers: isArrayOf(isObjectOf<WandboxCompiler>({
		name: isString,
		language: isString,
		version: isString,
		switches: isSwitches,
	})),
	fetchedAt: isNumber,
});

const CACHE_KEY = "easy-test:wandbox-compilers";
const HOUR_MS = 60 * 60 * 1000;

/** 規格を指定できる版のとき、C++ の規格のオプションを返す。`-std=gnu++2b` は GCC 11 と Clang 13 から使えるので、それより古い版は既定のままにする。 */
function cppStandard(compiler: string): string | undefined {
	const match = /^(gcc|clang)-(?:(\d+)|head)/.exec(compiler);
	if (!match) return undefined;
	const major = match[2] === undefined ? Infinity : Number(match[2]);
	return major >= (match[1] === "gcc" ? 11 : 13) ? runnerCatalog.wandbox.cppStandard : undefined;
}

class WandboxRunner implements CodeRunner {
	readonly kind = "wandbox";
	readonly id: string;
	readonly label: string;
	readonly preference: number;
	readonly guessesCompileError = true;
	private readonly optimization: string | undefined;
	private readonly http: HttpClient;
	private readonly compiler: WandboxCompiler;

	constructor(http: HttpClient, compiler: WandboxCompiler, label: string) {
		this.http = http;
		this.compiler = compiler;
		const usesAcl = compiler.language === "C++";
		// C++ は提出先の処理系とメジャー版を優先し、指定がなければ新しい安定版から使う。
		const wanted = /\b(gcc|clang)\s*(\d+)/i.exec(label);
		const actual = /^(gcc|clang)-(\d+)/i.exec(compiler.name);
		this.preference = !usesAcl ? 0 : !actual ? 10000
			: wanted ? (wanted[1]!.toLowerCase() === actual[1]!.toLowerCase() ? 0 : 1000) + Math.abs(Number(wanted[2]) - Number(actual[2]))
				: -Number(actual[2]);
		this.id = `wandbox:${compiler.name}`;
		this.label = `${compiler.language} ${compiler.name}${usesAcl ? " + ACL" : ""} [Wandbox]`;
		this.optimization = compiler.switches.find((item) => item["display-name"] === "Optimization")?.name;
	}

	supports(sourceCode: string): boolean {
		return this.compiler.language !== "C++" || !usesBoost(sourceCode);
	}

	async run(sourceCode: string, input: string, options: RunOptions): Promise<RunResult> {
		const usesAcl = this.compiler.language === "C++";
		const files = usesAcl ? await collectAclFiles(this.http, sourceCode) : new Map<string, string>();
		// Wandbox は Java を prog.java として保存するので、public な型はコンパイルできない
		const code = this.compiler.language === "Java" ? withoutPublicTypes(sourceCode) : sourceCode;
		const startedAt = Date.now();
		if (options.cancelled?.()) return {status: "CANCEL", input};
		const response = await this.http.send({
			url: runnerCatalog.wandbox.compileUrl, timeoutMs: 75_000,
			method: "POST",
			headers: {"Content-Type": "application/json"},
			body: JSON.stringify({
				compiler: this.compiler.name,
				code,
				stdin: input,
				options: this.optimization,
				...(usesAcl ? {
					// Wandbox は、複数のオプションを改行で区切る
					"compiler-option-raw": [cppStandard(this.compiler.name), "-I."].filter(Boolean).join("\n"),
					codes: [...files].map(([file, code]) => ({file, code})),
				} : {}),
			}),
		});
		const execTime = Date.now() - startedAt;
		if (response.status < 200 || response.status >= 300) throw new Error(`Wandbox HTTP ${response.status}`);
		const body = JSON.parse(response.text) as WandboxResponse;
		if (typeof body?.status !== "number" && typeof body?.status !== "string" && !body?.signal && !body?.compiler_error) {
			throw new Error("Invalid Wandbox response");
		}
		const output = body.program_output ?? "";
		const error = body.program_error ?? "";
		if (String(body.status) === "0" && !body.signal) return {status: "OK", exitCode: "0", execTime, input, output, error};
		// 警告もコンパイラの出力に入るので、プログラムが何か出力していれば実行時エラーにする
		const compileFailed = !body.signal && !output && !error && !!(body.compiler_output || body.compiler_error);
		return {
			status: compileFailed ? "CE" : "RE",
			exitCode: `${body.status ?? ""}${body.signal ? ` (${body.signal})` : ""}`,
			execTime,
			input,
			output: (body.compiler_output ?? "") + output,
			error: (body.compiler_error ?? "") + error,
		};
	}
}

export class WandboxRunnerProvider implements RunnerProvider {
	readonly deferred = "wandbox";
	private readonly http: HttpClient;
	private readonly state: KeyValueStore;

	constructor(http: HttpClient, state: KeyValueStore) {
		this.http = http;
		this.state = state;
	}

	compatible(language: JudgeLanguage, source: string): boolean {
		return language.family !== "cpp" || !usesBoost(source);
	}

	async runnersFor({family, label}: JudgeLanguage): Promise<readonly CodeRunner[]> {
		const compilers = await this.compilers();
		return compilers
			.filter(({language, version}) => resolveFamily(languageCatalog, `${language} ${version}`) === family)
			.map((compiler) => new WandboxRunner(this.http, compiler, label));
	}

	private async compilers(): Promise<readonly WandboxCompiler[]> {
		const cached = readStored(this.state, CACHE_KEY, isCompilerCache, null);
		if (cached && Date.now() - cached.fetchedAt < runnerCatalog.wandbox.cacheHours * HOUR_MS) return cached.compilers;
		const response = await this.http.send({url: runnerCatalog.wandbox.listUrl, timeoutMs: 5000});
		if (response.status !== 200) throw new Error(`Wandbox HTTP ${response.status}`);
		const data = {compilers: JSON.parse(response.text) as unknown, fetchedAt: Date.now()};
		if (!isCompilerCache(data)) throw new Error("Invalid Wandbox compiler list");
		this.state.set(CACHE_KEY, data);
		return data.compilers;
	}
}
