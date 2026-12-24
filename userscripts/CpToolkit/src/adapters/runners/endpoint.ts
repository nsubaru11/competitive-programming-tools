import {AppError, safeJsonParse, sleep} from "@cp-tools/shared";
import {type PublicServer, runnerCatalog} from "@catalog/tables";
import {usesAcl, usesBoost} from "@domain/execution/cpp-libraries";
import type {JudgeLanguage, RunOptions, RunResult} from "@domain/execution/result";
import {type Endpoint, type RunnerKey, SERVER_NAMES, targetKey} from "@domain/execution/runner-order";
import {LocalRunnerClient} from "@application/execution/local-runner";
import type {CodeRunner, RunnerProvider} from "@application/execution/runner-catalog";
import {endpointVersion, publicServerAt} from "@application/execution/runner-versions";
import {httpFailure, timeoutFailure} from "@application/ports/request-failure";
import type {HttpClient} from "@application/ports/services";
import {collectAclFiles} from "./cpp-libraries";
import {LocalRunnerProvider} from "./simple-runners";

const TIMEOUT = 30_000;

type ServerTarget = Endpoint & {readonly api: keyof typeof SERVER_NAMES};

/** 公開サーバーと同じコンパイラの指定を、URL で追加した接続先にも使う。 */
function compilerOptions(api: ServerTarget["api"], {family}: JudgeLanguage): string | undefined {
	return runnerCatalog.servers.find(server => server.api === api)?.options[family ?? ""];
}

/** server は、どの実行先の失敗かをエラーに示す名前。 */
async function request(http: HttpClient, server: string, url: string, data?: object): Promise<Record<string, unknown>> {
	const response = await http.send({
		url, method: data ? "POST" : "GET", timeoutMs: TIMEOUT,
		headers: {Accept: "application/json", "Content-Type": "application/json"},
		...(data && {body: JSON.stringify(data)}),
	});
	if (response.status < 200 || response.status >= 300) throw httpFailure(`${server} HTTP ${response.status}`, response.status);
	const result = safeJsonParse<unknown>(response.text, null);
	if (!result || typeof result !== "object" || Array.isArray(result)) throw new AppError("external", `${server} returned an invalid response.`);
	return result as Record<string, unknown>;
}

/**
 * Judge0 とは、文字列を base64 にしてやり取りする。base64 でないと、日本語の識別子を含むコンパイルエラーのように
 * 応答を UTF-8 にできない提出で、結果の代わりに HTTP 400 が返る。
 */
function toBase64(text: string): string {
	return btoa(Array.from(new TextEncoder().encode(text), byte => String.fromCharCode(byte)).join(""));
}

function fromBase64(value: unknown): string {
	if (typeof value !== "string") return "";
	// Judge0 の base64 は改行を含む
	return new TextDecoder().decode(Uint8Array.from(atob(value.replace(/\s/g, "")), char => char.charCodeAt(0)));
}

async function judge0(http: HttpClient, target: ServerTarget, language: JudgeLanguage, source: string, input: string, runOptions: RunOptions): Promise<RunResult> {
	const base = target.url + "/submissions";
	const options = compilerOptions("judge0", language);
	const {token} = await request(http, SERVER_NAMES.judge0, base + "?base64_encoded=true&wait=false", {
		language_id: Number(target.compiler), source_code: toBase64(source), stdin: toBase64(input),
		...(options !== undefined && {compiler_options: options}),
	});
	if (typeof token !== "string" || !/^[\w-]+$/.test(token)) throw new AppError("external", "Judge0 returned an invalid response.");
	const deadline = Date.now() + 60_000;
	for (let attempt = 0; Date.now() < deadline; attempt++) {
		await sleep(attempt === 0 ? 200 : Math.min(300 + 150 * attempt, 1500));
		if (runOptions.cancelled?.()) return {status: "CANCEL", input};
		const result = await request(http, SERVER_NAMES.judge0, base + "/" + token + "?base64_encoded=true");
		const status = result.status;
		if (!status || typeof status !== "object" || !("id" in status) || typeof status.id !== "number") throw new AppError("external", "Judge0 returned an invalid response.");
		const id = status.id;
		if (id === 1 || id === 2) continue;
		if (id === 3 && ((result.exit_code != null && String(result.exit_code) !== "0") || result.exit_signal)) {
			throw new AppError("external", "Judge0 reported success, but the program exited with an error.");
		}
		return {
			input, status: id === 3 ? "OK" : id === 5 ? "TLE" : id === 6 ? "CE" : id >= 7 && id <= 12 ? "RE" : "IE",
			// コンパイルの警告は compile_output に入る。実行できたときは、ほかの実行先と同じく標準エラーを出す
			output: fromBase64(result.stdout),
			error: id === 6 ? fromBase64(result.compile_output) : fromBase64(result.stderr) || fromBase64(result.message),
			...(typeof result.memory === "number" && {memory: result.memory}),
			...(result.time != null && Number.isFinite(Number(result.time)) && {execTime: Number(result.time) * 1000}),
			...(typeof result.exit_code === "number" && {exitCode: result.exit_code}),
		};
	}
	throw timeoutFailure("Judge0 timed out. The server may be busy.");
}

/** Compiler Explorer のコンパイラの診断には色の制御文字が入り、欄では文字化けに見える。 */
const ANSI_ESCAPE = /\u001b\[[0-9;]*[A-Za-z]/g;

function lines(value: unknown): string {
	if (!Array.isArray(value)) return "";
	return value.map(line => String(line.text ?? "")).join("\n");
}

async function godbolt(http: HttpClient, target: ServerTarget, language: JudgeLanguage, source: string, input: string, runOptions: RunOptions): Promise<RunResult> {
	const java = language.family === "java";
	// Compiler Explorer には AtCoder Library が無いので、使うヘッダーをソースと一緒に送る
	const acl = language.family === "cpp" && usesAcl(source) ? await collectAclFiles(http, source) : null;
	if (runOptions.cancelled?.()) return {status: "CANCEL", input};
	const options = compilerOptions("godbolt", language) ?? "";
	const result = await request(http, SERVER_NAMES.godbolt, target.url + "/api/compiler/" + target.compiler + "/compile", {
		// Java は既定の example.java に公開クラスを置けない。元のソースは別ファイルとして渡す。
		...(java ? {source: "// Main.java", files: [{filename: "Main.java", contents: source}]} : {source}),
		...(acl && {files: [...acl].map(([filename, contents]) => ({filename, contents}))}),
		compiler: target.compiler,
		// 不具合の調査用にソースを残す設定は使わない
		allowStoreCodeDebug: false,
		options: {
			userArguments: java ? "Main.java" : acl ? `${options} -I.` : options,
			executeParameters: {args: [], stdin: input}, compilerOptions: {executorRequest: true}, filters: {execute: true},
		},
	});
	const {code, didExecute, timedOut, truncated, execTime, buildResult} = result;
	if (typeof code !== "number" || typeof didExecute !== "boolean") throw new AppError("external", "Compiler Explorer returned an invalid response.");
	// コンパイルの診断は、応答によって buildResult の側にある
	const build = !didExecute && buildResult && typeof buildResult === "object" && "stderr" in buildResult ? lines(buildResult.stderr) : "";
	return {
		input,
		status: timedOut === true ? "TLE" : !didExecute ? "CE" : truncated === true ? "OLE" : code === 0 ? "OK" : "RE",
		exitCode: code, output: lines(result.stdout), error: (build || lines(result.stderr)).replace(ANSI_ESCAPE, ""),
		...(execTime != null && Number.isFinite(Number(execTime)) && {execTime: Number(execTime)}),
	};
}

function serverRunner(http: HttpClient, target: ServerTarget, language: JudgeLanguage, kind: RunnerKey, label: string): CodeRunner {
	const run = target.api === "judge0" ? judge0 : godbolt;
	// Boost は、Compiler Explorer では 30 秒を超えることがあり、Judge0 には無い。AtCoder Library は Judge0 に無い
	// 自分で追加したサーバーの中身は分からないので、公開サーバーだけに当てはめる
	const supports = (source: string): boolean => language.family !== "cpp" || !publicServerAt(target)
		|| (!usesBoost(source) && (target.api === "godbolt" || !usesAcl(source)));
	return {id: kind, kind, label, supports, run: (source, input, options) => run(http, target, language, source, input, options)};
}

/** 追加の操作なしで使える公開サーバー。言語ごとに1つの実行先になる。 */
export class PublicServerRunnerProvider implements RunnerProvider {
	private readonly http: HttpClient;
	private readonly server: PublicServer;

	constructor(http: HttpClient, server: PublicServer) {
		this.http = http;
		this.server = server;
	}

	async runnersFor(language: JudgeLanguage): Promise<readonly CodeRunner[]> {
		const {api, url, compilers, names} = this.server;
		const compiler = compilers[language.family ?? ""];
		if (!compiler) return [];
		const name = names[language.family ?? ""] ?? language.label;
		return [serverRunner(this.http, {api, url, compiler}, language, api, `${name} [${SERVER_NAMES[api]}]`)];
	}
}

/**
 * URL で追加した接続先の実行環境。list と run に対応するサーバーは、先に処理系を調べる。
 * ソースは送らない。言語に合う処理系が無ければ null、接続できなければ例外。
 */
export async function createEndpointRunner(http: HttpClient, target: Endpoint, language: JudgeLanguage): Promise<CodeRunner | null> {
	const key = targetKey(target);
	const {api} = target;
	if (api !== "local") {
		const address = target.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
		const name = endpointVersion(target, language.family ?? "");
		const label = name ? `${name} [${SERVER_NAMES[api]} ${address}]` : `${SERVER_NAMES[api]} ${target.compiler} [${address}]`;
		return serverRunner(http, {...target, api}, language, key, label);
	}
	const runners = await new LocalRunnerProvider(new LocalRunnerClient(http, () => target.url)).runnersFor(language);
	const runner = target.compiler ? runners.find(item => item.id === "local:" + target.compiler) : runners[0];
	if (!runner) return null;
	return {id: key, kind: key, label: runner.label, run: (source, input, options) => runner.run(source, input, options)};
}
