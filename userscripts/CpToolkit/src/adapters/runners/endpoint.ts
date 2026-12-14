import {sleep} from "@atcoder-tools/shared";
import {LocalRunnerClient} from "@application/execution/local-runner";
import type {CodeRunner} from "@application/execution/runner-catalog";
import type {HttpClient} from "@application/ports/services";
import type {JudgeLanguage, RunResult} from "@domain/execution/result";
import {type Endpoint, targetKey} from "@domain/execution/runner-order";
import {LocalRunnerProvider} from "./simple-runners";

const TIMEOUT = 30_000;

async function request(http: HttpClient, url: string, data?: object): Promise<Record<string, unknown>> {
	const response = await http.send({
		url, method: data ? "POST" : "GET", timeoutMs: TIMEOUT,
		headers: {Accept: "application/json", "Content-Type": "application/json"},
		...(data && {body: JSON.stringify(data)}),
	});
	if (response.status < 200 || response.status >= 300) throw new Error(`HTTP ${response.status}`);
	const result: unknown = JSON.parse(response.text);
	if (!result || typeof result !== "object" || Array.isArray(result)) throw new Error("Invalid API response");
	return result as Record<string, unknown>;
}

async function judge0(http: HttpClient, target: Endpoint, source: string, input: string): Promise<RunResult> {
	const base = target.url + "/submissions";
	const {token} = await request(http, base + "?wait=false", {
		language_id: Number(target.compiler), source_code: source, stdin: input,
	});
	if (typeof token !== "string" || !/^[\w-]+$/.test(token)) throw new Error("Invalid Judge0 token");
	for (let attempt = 0; attempt < 60; attempt++) {
		await sleep(attempt === 0 ? 200 : 750);
		const result = await request(http, base + "/" + token);
		const status = result.status;
		if (!status || typeof status !== "object" || !("id" in status) || typeof status.id !== "number") break;
		const id = status.id;
		if (id === 1 || id === 2) continue;
		return {
			input, status: id === 3 ? "OK" : id === 5 ? "TLE" : id === 6 ? "CE" : id >= 7 && id <= 12 ? "RE" : "IE",
			output: String(result.stdout ?? ""), error: String(result.compile_output ?? result.stderr ?? result.message ?? ""),
			...(typeof result.memory === "number" && {memory: result.memory}),
			...(result.time != null && Number.isFinite(Number(result.time)) && {execTime: Number(result.time) * 1000}),
			...(typeof result.exit_code === "number" && {exitCode: result.exit_code}),
		};
	}
	throw new Error("Judge0 did not return a final status");
}

function lines(value: unknown): string {
	if (!Array.isArray(value)) return "";
	return value.map(line => String(line.text ?? "")).join("\n");
}

async function godbolt(http: HttpClient, target: Endpoint, language: JudgeLanguage, source: string, input: string): Promise<RunResult> {
	const java = language.family === "java";
	const result = await request(http, target.url + "/api/compiler/" + target.compiler + "/compile", {
		// Java は既定の example.java に公開クラスを置けない。元のソースは別ファイルとして渡す。
		...(java ? {source: "// Main.java", files: [{filename: "Main.java", contents: source}]} : {source}),
		compiler: target.compiler,
		options: {
			userArguments: java ? "Main.java" : language.family === "cpp" ? "-std=gnu++23" : "",
			executeParameters: {args: [], stdin: input}, compilerOptions: {executorRequest: true}, filters: {execute: true},
		},
	});
	if (typeof result.code !== "number" || typeof result.didExecute !== "boolean") throw new Error("Invalid Compiler Explorer response");
	return {
		input, status: !result.didExecute ? "CE" : result.code === 0 ? "OK" : "RE",
		exitCode: result.code, output: lines(result.stdout), error: lines(result.stderr),
	};
}

/** URL ごとに独立した実行先。追加した接続先には、実行するときだけ通信する。 */
export function createEndpointRunner(http: HttpClient, target: Endpoint, language: JudgeLanguage): CodeRunner {
	const id = targetKey(target);
	const api = {local: "", judge0: "Judge0", godbolt: "Compiler Explorer"}[target.api];
	const address = target.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
	const local = new LocalRunnerProvider(new LocalRunnerClient(http, () => target.url));
	let resolved: Promise<CodeRunner> | undefined;
	return {
		id, kind: id, label: api ? `${api} ${target.compiler} [${address}]` : address + (target.compiler ? " · " + target.compiler : ""),
		async run(source, input, options) {
			const url = new URL(target.url);
			if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
				throw new Error("Invalid runner URL");
			}
			if (target.api === "judge0") return judge0(http, target, source, input);
			if (target.api === "godbolt") return godbolt(http, target, language, source, input);
			resolved ??= local.runnersFor(language).then(runners => {
				const runner = target.compiler ? runners.find(item => item.id === "local:" + target.compiler) : runners[0];
				if (!runner) throw new Error("No matching compiler at " + target.url);
				return runner;
			}).catch(error => {
				resolved = undefined;
				throw error;
			});
			return (await resolved).run(source, input, options);
		},
	};
}
