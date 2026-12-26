import {
	AppError,
	errorMessage,
	fromErrorInfo,
	type LocalRunnerCompilerInfo,
	type CompilerDiagnostic,
	type LocalRunnerHeaderOption,
	type LocalRunnerRequest,
	type LocalRunnerRunResponse,
	type LocalRunnerTransformResponse,
	safeJsonParse,
} from "@cp-tools/shared";
import type {JudgeLanguage, RunOptions} from "@domain/execution/result";
import {httpFailure} from "@application/ports/request-failure";
import {type HttpClient, type HttpResponse, RequestStoppedError} from "@application/ports/services";
import {orderLocalCompilers} from "./local-languages";
import {LocalRunnerError} from "./local-runner-error";

const METADATA_TIMEOUT_MS = 3_000;
const VERSION_CACHE_MS = 10_000;
const TRANSFORM_TIMEOUT_MS = 30_000;

function object(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function strings(value: unknown): value is string[] {
	return Array.isArray(value) && value.every(item => typeof item === "string");
}

function compiler(value: unknown): value is LocalRunnerCompilerInfo {
	return object(value) && typeof value.language === "string" && typeof value.compilerName === "string" && typeof value.label === "string"
		&& (value.family === undefined || typeof value.family === "string") && (value.match === undefined || strings(value.match));
}

function diagnostic(value: unknown): value is CompilerDiagnostic {
	return object(value) && typeof value.kind === "string" && typeof value.line === "number" && typeof value.column === "number"
		&& typeof value.code === "string" && typeof value.message === "string" && (value.importName === undefined || typeof value.importName === "string");
}

/** 失敗の状態を返した応答から、理由を読む。 */
function refusal({status, text}: HttpResponse): LocalRunnerError {
	const body = safeJsonParse<{stderr?: unknown; error?: unknown} | null>(text, null);
	const cause = httpFailure(`The server returned ${status}.`, status);
	// error は任意の項目なので、無ければ stderr を理由にする
	const {kind, message, hint} = fromErrorInfo(body?.error)
	?? new AppError("external", typeof body?.stderr === "string" && body.stderr ? body.stderr : cause.message);
	return new LocalRunnerError(kind, message, {hint, cause});
}

/** Local Runner との通信。URL は設定から毎回取得し、未設定なら通信しない。 */
export class LocalRunnerClient {
	private readonly http: HttpClient;
	private readonly endpoint: () => string | null;
	/**
	 * 言語の一覧。提出補助、ヘッダー、Easy Test+ が同じページで何度も使うので、接続先ごとにキャッシュする。
	 * 通信に失敗したら捨て、Local Runner を起動し直したあとは取り直す。
	 */
	private compilers: {readonly url: string; readonly list: Promise<LocalRunnerCompilerInfo[]>; settled: boolean} | null = null;

	private version: {url: string; expires: number; value: Promise<string>} | null = null;
	private warnedVersion = "";

	constructor(http: HttpClient, endpoint: () => string | null) {
		this.http = http;
		this.endpoint = endpoint;
	}

	get endpointUrl(): string | null {
		return this.endpoint();
	}

	isAvailable(): boolean {
		return this.endpoint() !== null;
	}

	list(refresh = false): Promise<LocalRunnerCompilerInfo[]> {
		const url = this.endpoint();
		if (this.compilers?.url === url && (!refresh || !this.compilers.settled)) return this.compilers.list;
		const list = this.post<unknown>({mode: "list"}, METADATA_TIMEOUT_MS).then(value => {
			if (!Array.isArray(value) || !value.every(compiler)) throw new LocalRunnerError("external", "Invalid compiler list from the server.", {code: "INVALID_RESPONSE"});
			return value;
		});
		if (url !== null) {
			const cached = {url, list, settled: false};
			this.compilers = cached;
			void list.then(() => { cached.settled = true; }, () => {
				if (this.compilers === cached) this.compilers = null;
			});
		}
		return list;
	}

	/** ページの言語に使う Local Runner の言語の識別子。同じ種類の言語が無ければ null。 */
	async compilerFor(language: JudgeLanguage): Promise<string | null> {
		return orderLocalCompilers(await this.list(), language)[0]?.compilerName ?? null;
	}

	/** 提出用に変換する。ヘッダーはブラウザがほかの文と並べて付けるので、ここでは付けない。compilerName を省くと Java。 */
	async transform(sourceCode: string, compilerName?: string): Promise<LocalRunnerTransformResponse> {
		await this.requireSubmissionApi();
		const request = {
			mode: "transform",
			sourceCode,
			...(compilerName !== undefined && {compilerName}),
			debug: false,
			validate: true,
			header: false,
		} as const;
		const response = await this.post<unknown>(request, TRANSFORM_TIMEOUT_MS);
		if (!object(response) || (response.status !== "success" && response.status !== "compileError") || typeof response.sourceCode !== "string"
			|| typeof response.diagnostics !== "string" || !Array.isArray(response.diagnosticItems) || !response.diagnosticItems.every(diagnostic)
			|| !strings(response.inlinedClasses)) throw new LocalRunnerError("external", "Invalid transform response from the server.", {code: "INVALID_RESPONSE"});
		return {status: response.status, sourceCode: response.sourceCode, diagnostics: response.diagnostics, diagnosticItems: response.diagnosticItems, inlinedClasses: response.inlinedClasses};
	}

	/** 提出物に付けるヘッダーの文。設定が無ければ null。compilerName を省くと Java。 */
	async header(compilerName: string | undefined, header: LocalRunnerHeaderOption): Promise<string | null> {
		await this.requireSubmissionApi();
		const response = await this.post<unknown>({mode: "header", ...(compilerName !== undefined && {compilerName}), header}, METADATA_TIMEOUT_MS);
		if (!object(response) || response.status !== "success" || (response.header !== null && typeof response.header !== "string")) {
			throw new LocalRunnerError("external", "Invalid header response from the server.", {code: "INVALID_RESPONSE"});
		}
		return response.header;
	}

	/**
	 * 編集中のソースを、先にコンパイルしておく。サーバーは受け付けだけをすぐに返す。
	 * compilerName は list で返された識別子で、サーバーが言語を選ぶのに使う。
	 */
	async precompile(sourceCode: string, compilerName?: string): Promise<void> {
		await this.post({mode: "precompile", sourceCode, ...(compilerName !== undefined && {compilerName}), debug: true}, 90_000);
	}

	/**
	 * ソースを実行する。サーバーはコンパイルが終わるのを待ってから実行し、コンパイルエラーも実行の結果として返す。
	 * 中止されたら通信を切り、{@link RequestStoppedError} を投げる。サーバーは切断を見て、解答を止める。
	 */
	run(sourceCode: string, input: string, compilerName?: string, onStop?: RunOptions["onStop"]): Promise<LocalRunnerRunResponse> {
		return this.post({mode: "run", sourceCode, ...(compilerName !== undefined && {compilerName}), stdin: input, debug: true}, 90_000, onStop);
	}

	/** 接続先の URL。未設定なら、通信せずに失敗させる。 */
	private requireUrl(): string {
		const url = this.endpoint();
		if (url === null) throw new LocalRunnerError("environment", "The linked server URL is not set.", {code: "UNREACHABLE"});
		return url;
	}

	/** 接続先から受け取ってキャッシュしたものを捨て、次に使うときに取り直す。 */
	private forget(url: string): void {
		if (this.compilers?.url === url) this.compilers = null;
		if (this.version?.url === url) this.version = null;
	}

	private async requireSubmissionApi(): Promise<void> {
		const url = this.requireUrl();
		if (this.version?.url !== url || Date.now() >= this.version.expires) {
			const value = this.post<unknown>({mode: "status"}, METADATA_TIMEOUT_MS).then(info => {
				if (!object(info) || info.status !== "running" || typeof info.version !== "string" || !/^\d+\.\d+\.\d+$/.test(info.version)) {
					throw new LocalRunnerError("external", "Invalid version response from the server.", {code: "INVALID_RESPONSE"});
				}
				return info.version;
			});
			const cached = {url, expires: Date.now() + VERSION_CACHE_MS, value};
			this.version = cached;
			void value.catch(() => { if (this.version === cached) this.version = null; });
		}
		const version = await this.version.value;
		if (url !== this.endpoint()) throw new LocalRunnerError("environment", "The server URL changed.", {code: "URL_CHANGED"});
		if (Number(version.split(".")[0]) < 2) {
			const key = url + "/" + version;
			const notify = this.warnedVersion !== key;
			this.warnedVersion = key;
			throw new LocalRunnerError("environment", `The linked server is version ${version}. Update it to 2.0.0 or later to prepare submissions and attach headers.`, {
				code: "UNSUPPORTED_VERSION",
				notify,
			});
		}
		this.warnedVersion = "";
	}

	/** 実行はサンプルの数だけ順番に待つことがあるので、既定では時間を制限しない。 */
	private async post<T>(request: LocalRunnerRequest, timeoutMs?: number, onStop?: RunOptions["onStop"]): Promise<T> {
		const url = this.requireUrl();
		const code = request.mode === "transform" || request.mode === "header" ? "CONNECTION_LOST" : "UNREACHABLE";
		let response;
		try {
			response = await this.http.send({
				url,
				method: "POST",
				headers: {"Content-Type": "application/json"},
				body: JSON.stringify(request),
				timeoutMs,
				...(onStop && {onStop}),
			});
		} catch (error) {
			if (error instanceof RequestStoppedError) throw error;
			this.forget(url);
			throw new LocalRunnerError("environment", errorMessage(error), {code, cause: error});
		}
		if (response.status < 200 || response.status >= 300) {
			this.forget(url);
			throw response.status === 0 ? new LocalRunnerError("environment", "The server did not respond.", {code}) : refusal(response);
		}
		try {
			return JSON.parse(response.text) as T;
		} catch {
			throw new LocalRunnerError("external", "Invalid JSON from the server.", {code: "INVALID_RESPONSE"});
		}
	}
}
