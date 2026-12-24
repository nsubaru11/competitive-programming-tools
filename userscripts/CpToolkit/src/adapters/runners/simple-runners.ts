import {AppError, buildQueryString, type LocalRunnerRunResponse, sleep, toEasyTestStatus} from "@cp-tools/shared";
import {runnerCatalog} from "@catalog/tables";
import {usesAcl, usesBoost} from "@domain/execution/cpp-libraries";
import type {JudgeLanguage, RunOptions, RunResult} from "@domain/execution/result";
import {orderLocalCompilers} from "@application/execution/local-languages";
import type {LocalRunnerClient} from "@application/execution/local-runner";
import type {CodeRunner, RunnerProvider} from "@application/execution/runner-catalog";
import {httpFailure, timeoutFailure} from "@application/ports/request-failure";
import {type HttpClient, RequestStoppedError} from "@application/ports/services";

const PAIZA_STATUS_INTERVAL_MS = 1000;
const PAIZA_MAX_STATUS_CHECKS = 60;

type PaizaCreated = {id: string; status: string};
type PaizaStatus = {status: string};
type PaizaDetails = {
	exit_code: number;
	build_exit_code: number;
	time: string;
	memory: string;
	stdout: string;
	stderr: string;
	build_stdout: string;
	build_stderr: string;
	build_result: string;
	result: string;
};

class PaizaRunner implements CodeRunner {
	readonly kind = "paiza";
	readonly id: string;
	readonly label: string;
	private readonly http: HttpClient;
	private readonly language: string;

	constructor(http: HttpClient, language: string, label: string) {
		this.http = http;
		this.language = language;
		this.id = `paiza:${language}`;
		this.label = `${label} [PaizaIO]`;
	}

	supports(sourceCode: string): boolean {
		// AtCoder Library と Boost は入っていない
		return this.language !== "cpp" || (!usesAcl(sourceCode) && !usesBoost(sourceCode));
	}

	async run(sourceCode: string, input: string, options: RunOptions): Promise<RunResult> {
		let {id, status} = await this.request<PaizaCreated>("create", {
			source_code: sourceCode,
			language: this.language,
			input,
			longpoll: "true",
			longpoll_timeout: "10",
		}, "POST");
		if (typeof id !== "string" || !id) throw new AppError("external", "Invalid PaizaIO run ID");
		for (let check = 0; status === "running"; check++) {
			if (check === PAIZA_MAX_STATUS_CHECKS) throw timeoutFailure("PaizaIO timed out.");
			await sleep(PAIZA_STATUS_INTERVAL_MS);
			if (options.cancelled?.()) return {status: "CANCEL", input};
			({status} = await this.request<PaizaStatus>("get_status", {id}));
		}
		if (options.cancelled?.()) return {status: "CANCEL", input};
		if (status !== "completed") throw new AppError("external", "Invalid PaizaIO status");
		const details = await this.request<PaizaDetails>("get_details", {id});
		const measured = {
			input,
			...(Number.isFinite(Number(details.time)) && {execTime: Number(details.time) * 1000}),
			...(Number.isFinite(Number(details.memory)) && {memory: Number(details.memory) / 1000}),
		};
		if (details.build_result === "failure") {
			return {
				...measured,
				status: "CE",
				exitCode: details.build_exit_code,
				output: details.build_stdout,
				error: details.build_stderr,
			};
		}
		const result = details.result;
		if (result !== "success" && result !== "timeout" && result !== "failure") throw new AppError("external", "Invalid PaizaIO result");
		if (result === "success" && (String(details.exit_code) !== "0" || typeof details.stdout !== "string"
			|| (details.build_result != null && details.build_result !== "success"))) {
			throw new AppError("external", "Inconsistent PaizaIO success response");
		}
		return {
			...measured,
			status: result === "success" ? "OK" : result === "timeout" ? "TLE" : "RE",
			exitCode: details.exit_code,
			output: details.stdout,
			error: details.stderr,
		};
	}

	private async request<T>(path: string, query: Record<string, string>, method: "GET" | "POST" = "GET"): Promise<T> {
		const base = `${runnerCatalog.paiza.apiBase}/${path}`;
		const data = buildQueryString({...query, api_key: "guest"});
		const response = await this.http.send(method === "POST"
			? {url: base, method, timeoutMs: 20_000, headers: {"Content-Type": "application/x-www-form-urlencoded"}, body: data}
			: {url: base + "?" + data, method, timeoutMs: 10_000});
		if (response.status !== 200) throw httpFailure(`PaizaIO HTTP ${response.status}`, response.status);
		return JSON.parse(response.text) as T;
	}
}

export class PaizaRunnerProvider implements RunnerProvider {
	private readonly http: HttpClient;

	constructor(http: HttpClient) {
		this.http = http;
	}

	async runnersFor({family}: JudgeLanguage): Promise<readonly CodeRunner[]> {
		return runnerCatalog.paiza.languages
			.filter(entry => entry.family === family)
			.map(({language, label}) => new PaizaRunner(this.http, language, label));
	}
}

/** 実行したソースで増えた行数。0 か、bundle で分からないときは付けない。 */
function lineOffsetOf({lineOffset}: LocalRunnerRunResponse): {lineOffset?: number} {
	if (!lineOffset || lineOffset.transform === null) return {};
	const lines = lineOffset.header + lineOffset.transform;
	return lines === 0 ? {} : {lineOffset: lines};
}

class LocalCodeRunner implements CodeRunner {
	readonly kind = "local";
	readonly id: string;
	readonly label: string;
	readonly preference?: number;
	private readonly client: LocalRunnerClient;
	private readonly compilerName: string;

	constructor(client: LocalRunnerClient, compilerName: string, label: string, preference?: number) {
		this.client = client;
		this.compilerName = compilerName;
		this.id = `local:${compilerName}`;
		const url = client.endpointUrl;
		this.label = url && URL.canParse(url) ? `${label} [${new URL(url).host}]` : label;
		if (preference !== undefined) this.preference = preference;
	}

	prepare(sourceCode: string): Promise<unknown> {
		return this.client.precompile(sourceCode, this.compilerName);
	}

	async run(sourceCode: string, input: string, options: RunOptions): Promise<RunResult> {
		let response: LocalRunnerRunResponse;
		try {
			response = await this.client.run(sourceCode, input, this.compilerName, options.onStop);
		} catch (error) {
			if (error instanceof RequestStoppedError) return {status: "CANCEL", input};
			throw error;
		}
		if (response.status === "compileError") {
			return {status: "CE", input, error: response.stderr || "Compilation failed.", ...lineOffsetOf(response)};
		}
		return {
			status: toEasyTestStatus(response.status, response.exitCode, response.stdoutTruncated),
			exitCode: String(response.exitCode),
			execTime: Number(response.time),
			...(response.memory > 0 ? {allocatedMemory: Number(response.memory)} : {}),
			...(response.peakMemory !== undefined && response.peakMemory > 0 ? {memory: Number(response.peakMemory)} : {}),
			input,
			output: response.stdout ?? "",
			error: response.stderr ?? "",
			...lineOffsetOf(response),
		};
	}
}

export class LocalRunnerProvider implements RunnerProvider {
	readonly background = "local";
	private readonly client: LocalRunnerClient;

	constructor(client: LocalRunnerClient) {
		this.client = client;
	}

	get address(): string | null {
		const url = this.client.endpointUrl;
		return url && URL.canParse(url) ? new URL(url).host : null;
	}

	/** ページの言語と同じ種類の実行環境を、使う順に返す。サーバーが順番を決めたときだけ、その順位を付ける。 */
	async runnersFor(language: JudgeLanguage): Promise<readonly CodeRunner[]> {
		if (!this.client.isAvailable()) return [];
		const ordered = orderLocalCompilers(await this.client.list(true), language);
		const ranked = ordered.some(({match}) => match !== undefined);
		return ordered.map(({compilerName, label}, index) => new LocalCodeRunner(this.client, compilerName, label, ranked ? index : undefined));
	}
}

/** 入力した文字列をそのまま出力として扱う。Text で提出する問題のために使う。 */
class TextRunner implements CodeRunner {
	readonly kind = "browser";
	readonly id = "browser:text";
	readonly label = "Text";

	async run(sourceCode: string, input: string, _options: RunOptions): Promise<RunResult> {
		return {status: "OK", exitCode: "0", input, output: sourceCode};
	}
}

export class TextRunnerProvider implements RunnerProvider {
	async runnersFor({family}: JudgeLanguage): Promise<readonly CodeRunner[]> {
		return family === "text" ? [new TextRunner()] : [];
	}
}
