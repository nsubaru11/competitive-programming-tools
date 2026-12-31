import {describe, expect, mock, test} from "bun:test";
import {errorText, type LocalRunnerRunResponse, Logger} from "@cp-tools/shared";
import type {JudgeLanguage, RunResult} from "@domain/execution/result";
import {runnerPolicy} from "@domain/execution/runner-order";
import {LocalRunnerClient} from "@application/execution/local-runner";
import {isUnreachable} from "@application/execution/local-runner-error";
import {type CodeRunner, RunnerCatalogService} from "@application/execution/runner-catalog";
import {RETRY_AFTER_MS, RunnerFailures} from "@application/execution/runner-failures";
import {type EnvironmentView, RunnerSelection} from "@application/execution/runner-selection";
import {SampleBatch} from "@application/execution/sample-batch";
import {TestSession} from "@application/execution/test-session";
import {httpFailure, timeoutFailure} from "@application/ports/request-failure";
import {FakeHttpClient, MemoryStore} from "../support/fakes";

const JSON_OK = (body: unknown) => ({status: 200, text: JSON.stringify(body)});

const ok = async (): Promise<RunResult> => ({status: "OK", input: "", output: "1"});

const runner = (id: string, kind: CodeRunner["kind"]): CodeRunner => ({id, kind, label: id, run: ok});

function setup(runners: readonly CodeRunner[]) {
	let language: JudgeLanguage | null = {id: "L1", label: "Java 24", family: "java"};
	const catalog = new RunnerCatalogService(() => [{runnersFor: async () => runners}], ["local", "judge", "paiza"], 3);
	const state = new MemoryStore();
	const selection = new RunnerSelection(() => language, catalog, state);
	const shown: (string | undefined)[] = [];
	const view: EnvironmentView = {
		show: (_candidates, selected) => {
			shown.push(selected);
		},
	};
	return {
		catalog, selection, state, view, shown,
		setLanguage: (next: JudgeLanguage | null) => void (language = next),
	};
}

describe("LocalRunnerClient", () => {
	const output: LocalRunnerRunResponse = {
		status: "success", exitCode: 0, stdout: "ok", stderr: "", time: 1, stdoutTruncated: false, stderrTruncated: false, memory: 1,
	};

	test("URL が未設定なら利用できない", () => {
		const client = new LocalRunnerClient(new FakeHttpClient(() => JSON_OK([])), () => null);
		expect(client.isAvailable()).toBe(false);
	});

	test("事前コンパイルは、言語とソースを送るだけで結果を待たない", async () => {
		const http = new FakeHttpClient(() => JSON_OK({status: "accepted"}));
		const client = new LocalRunnerClient(http, () => "http://localhost:8080");
		await client.precompile("code", "cpp");
		expect(JSON.parse(http.requests[0]?.body ?? "{}")).toEqual({
			mode: "precompile", sourceCode: "code", compilerName: "cpp", debug: true,
		});
	});

	test("実行は1回のリクエストで、ソースと入力を送る", async () => {
		const http = new FakeHttpClient(() => JSON_OK(output));
		const client = new LocalRunnerClient(http, () => "http://localhost:8080");
		expect(await client.run("code", "in", "python3")).toEqual(output);
		expect(http.requests.map(({body}) => JSON.parse(body ?? "{}"))).toEqual([
			{mode: "run", sourceCode: "code", compilerName: "python3", stdin: "in", debug: true},
		]);
	});

	test("言語を指定しなければ送らない", async () => {
		const http = new FakeHttpClient(() => JSON_OK(output));
		const client = new LocalRunnerClient(http, () => "http://localhost:8080");
		await client.run("code", "");
		expect(JSON.parse(http.requests[0]?.body ?? "{}")).not.toHaveProperty("compilerName");
	});

	test("サーバーの失敗はそのまま伝える", async () => {
		const http = new FakeHttpClient(() => ({status: 400, text: ""}));
		const client = new LocalRunnerClient(http, () => "http://localhost:8080");
		await expect(client.run("code", "")).rejects.toThrow("The server returned 400.");
		expect(http.requests).toHaveLength(1);
	});

	test("サーバーが理由を返したら、状態の番号の代わりに伝える", async () => {
		const http = new FakeHttpClient(() => ({status: 400, text: JSON.stringify({status: "badRequest", stderr: "Unknown language."})}));
		const client = new LocalRunnerClient(http, () => "http://localhost:8080");
		await expect(client.run("code", "")).rejects.toMatchObject({message: "Unknown language."});
	});

	test("サーバーが error を返したら、文と次にすることを使う", async () => {
		const error = {kind: "input", message: "Header is not set: short.", hint: "Set it with lr setheader short <file>.", code: "UNREACHABLE", retryable: false};
		const http = new FakeHttpClient(() => ({status: 400, text: JSON.stringify({status: "badRequest", stderr: "old text", error})}));
		const failure = await new LocalRunnerClient(http, () => "http://localhost:8080").run("code", "").catch((caught: unknown) => caught);
		expect(errorText(failure)).toBe("Header is not set: short.\n  Set it with lr setheader short <file>.");
		// サーバーの code を、こちらの「接続できない」と取り違えない
		expect(isUnreachable(failure)).toBe(false);
	});

	test("言語の一覧はキャッシュし、通信に失敗したら取り直す", async () => {
		let fail = false;
		const http = new FakeHttpClient(() => (fail ? {status: 500, text: ""} : JSON_OK([])));
		const client = new LocalRunnerClient(http, () => "http://localhost:8080");
		await client.list();
		await client.list();
		expect(http.requests).toHaveLength(1);
		fail = true;
		await expect(client.run("code", "")).rejects.toThrow("The server returned 500.");
		fail = false;
		await client.list();
		expect(http.requests).toHaveLength(3);
	});

	test("ヘッダーを先に返すサーバーの、先頭に改行の付いた応答を読める", async () => {
		const http = new FakeHttpClient(() => ({status: 200, text: `\n${JSON.stringify(output)}`}));
		const client = new LocalRunnerClient(http, () => "http://localhost:8080");
		expect(await client.run("code", "")).toEqual(output);
	});
	test("壊れた一覧のあとは次のリクエストで取り直す", async () => {
		let calls = 0;
		const http = new FakeHttpClient(() => ++calls === 1 ? {status: 200, text: "{"} : JSON_OK([]));
		const client = new LocalRunnerClient(http, () => "http://localhost");
		await expect(client.list()).rejects.toThrow("Invalid JSON");
		expect(await client.list()).toEqual([]);
		expect(calls).toBe(2);
	});

	test("準備リクエストを送ったあとの切断はオフラインの簡易変換へ戻さない", async () => {
		const http = new FakeHttpClient(({body}) => {
			if (JSON.parse(String(body)).mode === "status") return JSON_OK({status: "running", version: "2.0.0"});
			return {status: 0, text: ""};
		});
		const client = new LocalRunnerClient(http, () => "http://localhost");
		await expect(client.transform("source")).rejects.toMatchObject({code: "CONNECTION_LOST"});
		await expect(client.header("java", true)).rejects.toMatchObject({code: "CONNECTION_LOST"});
	});

	test("1.x では実行を許し、提出用 API には送信せず更新を案内する", async () => {
		const modes: string[] = [];
		const http = new FakeHttpClient(({body}) => {
			const {mode} = JSON.parse(String(body));
			modes.push(mode);
			return JSON_OK(mode === "status" ? {status: "running", version: "1.1.0"} : output);
		});
		const client = new LocalRunnerClient(http, () => "http://localhost");
		await expect(client.header("java", true)).rejects.toMatchObject({notify: true});
		await expect(client.transform("source")).rejects.toMatchObject({notify: false});
		await client.run("source", "");
		expect(modes).toEqual(["status", "run"]);
	});

});

describe("RunnerCatalogService", () => {
	const language: JudgeLanguage = {id: "6056", label: "Java 24", family: "java"};
	const runner = (id: string, kind: CodeRunner["kind"], run: () => Promise<RunResult>, label = id): CodeRunner => ({
		id,
		kind,
		label,
		run,
	});
	const ok = async (): Promise<RunResult> => ({status: "OK", input: "", output: "1"});
	const catalog = (runners: readonly CodeRunner[]) => new RunnerCatalogService(
		() => [{runnersFor: async () => runners}, {runnersFor: () => Promise.reject(new Error("offline"))}],
		["local", "judge", "paiza"],
		3,
	);

	test("設定の順に並べ、取得に失敗した候補は無視する", async () => {
		const candidates = await catalog([runner("p", "paiza", ok), runner("j", "judge", ok), runner("l", "local", ok)]).candidates(language);
		expect(candidates.map(({id}) => id)).toEqual(["l", "j", "p"]);
	});

	test("候補を取得できなかった理由を記録する", async () => {
		const logged: unknown[] = [];
		const logger = new Logger([{minLevel: "debug", write: ({error}) => void logged.push(error)}]);
		const offline = new Error("offline");
		const runnersFor = () => Promise.reject(offline);
		const service = new RunnerCatalogService(() => [{runnersFor}, {runnersFor, background: "local"}], ["local"], 3, undefined, undefined, undefined, logger);
		expect(await service.candidates(language)).toEqual([]);
		expect(logged).toEqual([offline, offline]);
	});

	test("同じ種類の中では表記が近い順に並べる", async () => {
		const candidates = await catalog([runner("far", "judge", ok, "Rust"), runner("near", "judge", ok, "Java 24")]).candidates(language);
		expect(candidates[0]?.id).toBe("near");
	});

	test("実行環境が順位を決めていれば、表記の近さより優先する", async () => {
		const runners: CodeRunner[] = [
			{...runner("far", "local", ok, "Rust"), preference: 0},
			{...runner("near", "local", ok, "Java 24"), preference: 1},
			runner("judge", "judge", ok, "Java 24"),
		];
		const candidates = await catalog(runners).candidates(language);
		expect(candidates.map(({id}) => id)).toEqual(["far", "near", "judge"]);
	});

	test("サイトの言語と同じ表記の環境を、同じ種類の先頭に並べる", async () => {
		const labels = ["C++23 (GCC 15.2.0)", "C++23 (Clang 21.1.0)", "C++20 (GCC 12.2.0)"];
		for (const label of labels) {
			const runners = labels.map(item => runner(item, "judge", ok, `${item} [AtCoder]`));
			const candidates = await catalog(runners).candidates({id: "1", label, family: "cpp"});
			expect(candidates[0]?.id).toBe(label);
		}
	});

	test("内部エラーなら次の候補で実行する", async () => {
		const failing = mock(async (): Promise<RunResult> => ({status: "IE", input: ""}));
		const service = catalog([]);
		const result = await service.test(
			[runner("a", "local", failing), runner("b", "judge", ok)],
			"a",
			"code",
			{title: "t", input: "", output: "1"},
			{trim: true, split: true},
		);
		expect(failing).toHaveBeenCalledTimes(1);
		expect(result.status).toBe("AC");
	});

	test("実行先が1つなら、内部エラーでも同じ実行先で上限まで試す", async () => {
		const failing = mock(async (): Promise<RunResult> => ({status: "IE", input: ""}));
		const result = await catalog([]).test([runner("a", "paiza", failing)], "a", "code", {title: "t", input: "", output: "1"}, {});
		expect(failing).toHaveBeenCalledTimes(3);
		expect(result.status).toBe("IE");
	});

	test("回数の制限と通信のタイムアウトでは、同じ実行先に続けて送らない", async () => {
		const attempts = async (error: unknown) => {
			const failing = mock(() => Promise.reject(error));
			await catalog([]).test([runner("a", "judge0", failing)], "a", "code", {title: "t", input: "", output: "1"}, {});
			return failing.mock.calls.length;
		};
		expect(await attempts(httpFailure("Judge0 HTTP 429", 429))).toBe(1);
		expect(await attempts(timeoutFailure("PaizaIO timed out."))).toBe(1);
		const limited = new LocalRunnerClient(new FakeHttpClient(() => ({status: 429, text: ""})), () => "http://localhost:8080");
		expect(await attempts(await limited.run("code", "").catch((error: unknown) => error))).toBe(1);
		// ほかの失敗は、文に同じ語があっても送り直す
		expect(await attempts(httpFailure("Judge0 HTTP 500", 500))).toBe(3);
		expect(await attempts(new Error("timed out"))).toBe(3);
	});

	test("内部エラーになった実行先は、記録を消すまで自動選択の後ろに回す", async () => {
		const service = catalog([]);
		const runners = [runner("a", "local", () => Promise.reject(new Error("offline"))), runner("b", "judge", ok)];
		const priority = ["local", "judge"] as const;
		expect(await service.test(runners, "a", "code", {title: "t", input: "", output: "1"}, {})).toMatchObject({status: "AC", switched: true});
		expect(service.automatic(runners, priority).map(({id}) => id)).toEqual(["b", "a"]);
		service.recover();
		expect(service.automatic(runners, priority).map(({id}) => id)).toEqual(["a", "b"]);
	});

	test("例外も内部エラーとして扱う", async () => {
		const service = catalog([]);
		const result = await service.test(
			[runner("a", "local", () => Promise.reject(new Error("boom")))],
			"a",
			"code",
			{title: "t", input: "", output: null},
			{},
		);
		expect(result).toMatchObject({status: "IE", error: "Error: boom"});
	});
});

describe("RunnerSelection", () => {
	test("一覧更新で候補数にかかわらず失敗履歴を一度だけ読み、次回は再取得する", async () => {
		const get = mock(() => ({judge0: 200}));
		const failures = new RunnerFailures({get, set() {}}, () => 100);
		const items = [runner("judge0", "judge0"), runner("p", "paiza"), runner("a", "judge")];
		const service = new RunnerCatalogService(() => [{runnersFor: async () => items}], ["judge0", "paiza", "judge"], 1, undefined, undefined, failures);
		const selection = new RunnerSelection(() => java, service, new MemoryStore());
		const view: EnvironmentView = {
			show(candidates, selected, state) {
				expect(selected).toBe("p");
				expect(candidates.map(state.remaining)).toEqual([100, 0, 0]);
			}
		};
		await selection.refresh(view);
		expect(get).toHaveBeenCalledTimes(1);
		selection.select(view);
		expect(get).toHaveBeenCalledTimes(2);
	});
	test("先頭の候補が内部エラーなら後回しの Wandbox を取得して再試行する", async () => {
		const deferred = mock(async () => [runner("w", "wandbox")]);
		const service = new RunnerCatalogService(() => [
			{runnersFor: async () => [{...runner("j", "judge"), run: async () => ({status: "IE", input: ""})}]},
			{deferred: "wandbox", runnersFor: deferred},
		], ["judge", "wandbox"], 3);
		const selection = new RunnerSelection(() => ({id: "1", label: "Java", family: "java"}), service, new MemoryStore());
		await selection.refresh({show() {}});
		expect(deferred).not.toHaveBeenCalled();
		const session = new TestSession(service, selection, {onBusyChange() {}, onPendingChange() {}});
		const result = await session.start({title: "1", input: "", output: "1"}, "", "j", undefined, {});
		expect(result).toMatchObject({status: "AC", switched: true});
		expect(deferred).toHaveBeenCalledTimes(1);
	});

	test("連携サーバーが後順位なら先に実行可能になり、取得後は全処理系を手動選択できる", async () => {
		const list = Promise.withResolvers<CodeRunner[]>();
		const service = new RunnerCatalogService(() => [
			{runnersFor: async () => [runner("j", "judge")]},
			{background: "local", runnersFor: () => list.promise},
		], ["judge", "local"], 3);
		const selection = new RunnerSelection(() => java, service, new MemoryStore());
		const ready = Promise.withResolvers<void>();
		await selection.refresh({show(items) { if (items.length === 3) ready.resolve(); }});
		expect(selection.automatic?.id).toBe("j");
		list.resolve([runner("local:a", "local"), runner("local:b", "local")]);
		await ready.promise;
		expect(selection.candidates.map(item => item.id).sort()).toEqual(["j", "local:a", "local:b"]);
	});

	const url = "http://localhost:8081/";
	const added = {api: "local", url, compiler: ""} as const;
	const addedKey = `url:local::${url}` as const;
	const java = {id: "1", label: "Java", family: "java"};

	test("追加した URL の手動指定は、候補の読み込みの前後で変わらない", async () => {
		const service = new RunnerCatalogService(() => [], ["local"], 3, async () => runner(addedKey, addedKey));
		const state = new MemoryStore();
		const selection = new RunnerSelection(() => java, service, state, {priority: () => [added]});
		selection.remember(addedKey);
		const loading = selection.ready({show() {}});
		expect(selection.explicit).toBe(addedKey);
		await loading;
		expect(selection.explicit).toBe(addedKey);
	});

	test("追加した URL が使えなければ、候補にせず次の実行先を選ぶ", async () => {
		const service = new RunnerCatalogService(() => [{runnersFor: async () => [runner("j", "judge")]}], ["local", "judge"], 3,
			() => Promise.reject(new Error("offline")));
		const selection = new RunnerSelection(() => java, service, new MemoryStore(), {priority: () => [added, "judge"]});
		await selection.refresh({show() {}});
		expect(selection.automatic?.id).toBe("j");
		expect(selection.candidates.map(({id}) => id)).toEqual(["j"]);
	});

	test("手動指定はサイトごとに分け、分ける前の外部サービスの指定は引き継がない", async () => {
		const service = new RunnerCatalogService(() => [], ["local"], 3);
		const state = new MemoryStore();
		const at = (site: string) => new RunnerSelection(() => java, service, state, {site});
		at("atcoder").remember("paiza:java");
		expect(at("codeforces").explicit).toBeUndefined();
		expect(at("atcoder").explicit).toBe("paiza:java");
		state.set("easy-test:runner-selection", {"1": "wandbox:java"});
		expect(at("atcoder").explicit).toBeUndefined();
		state.set("easy-test:runner-selection", {"1": "atcoder:1"});
		expect(at("atcoder").explicit).toBe("atcoder:1");
	});

	test("優先順を変えると、次の実行の前に候補を取り直す", async () => {
		const service = new RunnerCatalogService(() => [{runnersFor: async () => [runner("l", "local"), runner("j", "judge")]}], ["local", "judge"], 3);
		let order: ("local" | "judge")[] = ["local", "judge"];
		const selection = new RunnerSelection(() => java, service, new MemoryStore(), {priority: () => order});
		const view = {show() {}};
		await selection.ready(view);
		expect(selection.automatic?.id).toBe("l");
		order = ["judge"];
		await selection.ready(view);
		expect(selection.automatic?.id).toBe("j");
	});

	test("連携サーバーを選んでいないときは、事前コンパイルの対象にしない", async () => {
		const service = new RunnerCatalogService(() => [{runnersFor: async () => [runner("l", "local"), runner("j", "judge")]}], ["local", "judge"], 3);
		const selection = new RunnerSelection(() => java, service, new MemoryStore(), {priority: () => ["judge", "local"]});
		await selection.refresh({show() {}});
		expect(selection.local()).toBeUndefined();
		selection.remember("l");
		expect(selection.local()?.id).toBe("l");
	});

	test("優先順に追加した外部サービスだけを再試行に使う", async () => {
		const run = mock(ok);
		const unused = mock(ok);
		const catalog = new RunnerCatalogService(() => [{
			runnersFor: async () => [
				{...runner("l", "local"), run: async (): Promise<RunResult> => ({status: "IE", input: ""})},
				{...runner("p", "paiza"), run: unused},
				{...runner("w", "wandbox"), run},
			]
		}], ["local", "paiza", "wandbox"], 3);
		const selection = new RunnerSelection(() => ({id: "1", label: "Java", family: "java"}), catalog, new MemoryStore(), {priority: () => ["local", "wandbox"]});
		await selection.refresh({show() {}});
		const session = new TestSession(catalog, selection, {onBusyChange() {}, onPendingChange() {}});
		await session.start({title: "1", input: "", output: "1"}, "code", "l", undefined, {});
		expect(run).toHaveBeenCalledTimes(1);
		expect(unused).not.toHaveBeenCalled();
	});

	test("言語別設定から外した実行先は自動選択や再試行に使わず手動では選べる", async () => {
		const local = {...runner("l", "local"), run: mock(ok)};
		const judge = {...runner("j", "judge"), run: async (): Promise<RunResult> => ({status: "IE", input: ""})};
		const catalog = new RunnerCatalogService(() => [{runnersFor: async () => [local, judge]}], ["local", "judge"], 3);
		const selection = new RunnerSelection(() => ({id: "1", label: "Java", family: "java"}), catalog, new MemoryStore(), {priority: () => ["judge"]});
		const view = {show: mock(() => undefined)};
		await selection.refresh(view);
		expect(selection.automatic?.id).toBe("j");
		const session = new TestSession(catalog, selection, {onBusyChange() {}, onPendingChange() {}});
		await session.start({title: "1", input: "", output: "1"}, "", "j", undefined, {});
		expect(local.run).not.toHaveBeenCalled();
		selection.remember("l");
		selection.select(view);
		await session.start({title: "1", input: "", output: "1"}, "", "l", undefined, {});
		expect(local.run).toHaveBeenCalledTimes(1);
	});

	test("自動では言語の順序に従い、手動の選択を優先する。選んだ環境だけ先読みする", async () => {
		const preload = mock(async () => undefined);
		const deferred = mock(async () => [runner("wandbox:java", "wandbox")]);
		const catalog = new RunnerCatalogService(() => [
			{runnersFor: async () => [runner("l", "local"), {...runner("b", "browser"), preload}]},
			{deferred: "wandbox", runnersFor: deferred},
		], ["local", "browser", "wandbox"], 3);
		const selection = new RunnerSelection(() => ({id: "1", label: "Java", family: "java"}), catalog, new MemoryStore(),
			{priority: () => ["browser", "judge", "local"]});
		const show = mock(() => undefined);
		await selection.refresh({show});
		expect(show).toHaveBeenLastCalledWith(selection.candidates, "b",
			expect.objectContaining({automatic: expect.objectContaining({id: "b"}), skipped: false}));
		expect(preload).toHaveBeenCalledTimes(1);
		expect(deferred).not.toHaveBeenCalled();
		selection.remember("l");
		selection.select({show});
		expect(show).toHaveBeenLastCalledWith(selection.candidates, "l",
			expect.objectContaining({automatic: expect.objectContaining({id: "b"}), skipped: false}));
		selection.remember("wandbox:java");
		await selection.refresh({show});
		expect(deferred).toHaveBeenCalledTimes(1);
		expect(show).toHaveBeenLastCalledWith(selection.candidates, "wandbox:java",
			expect.objectContaining({automatic: expect.objectContaining({id: "b"}), skipped: false}));
		expect(catalog.automatic([runner("wandbox:java", "wandbox")], ["local"])).toEqual([]);
	});

	test("Local Runner が使えるときは、それを選ぶ", async () => {
		const {selection, view, shown} = setup([runner("j", "judge"), runner("l", "local")]);
		await selection.refresh(view);
		expect(shown).toEqual(["l"]);
		expect(selection.local()?.id).toBe("l");
	});

	test("同じ言語のままなら前の選択を引き継ぎ、言語が変われば保存した選択を使う", async () => {
		const {selection, view, shown, setLanguage} = setup([runner("j", "judge"), runner("p", "paiza")]);
		await selection.refresh(view);
		selection.remember("p");
		await selection.refresh(view);
		expect(shown).toEqual(["j", "p"]);
		setLanguage({id: "L2", label: "C++ 23", family: "cpp"});
		await selection.refresh(view);
		expect(shown.at(-1)).toBe("j");
		setLanguage({id: "L1", label: "Java 24", family: "java"});
		await selection.refresh(view);
		expect(shown.at(-1)).toBe("p");
	});

	test("候補を再取得すると後から起動した Local Runner を選ぶ", async () => {
		const available = [runner("j", "judge")];
		const {selection, view, shown} = setup(available);
		await selection.refresh(view);
		available.push(runner("l", "local"));
		await selection.refresh(view);
		expect(shown).toEqual(["j", "l"]);
	});

	test("手動選択はローカルより優先し、自動に戻せる", async () => {
		const {selection, view, shown} = setup([runner("j", "judge"), runner("l", "local")]);
		selection.remember("j");
		await selection.refresh(view);
		expect(shown.at(-1)).toBe("j");
		selection.remember("");
		await selection.refresh(view);
		expect(shown.at(-1)).toBe("l");
	});

	test("言語が選ばれていなければ、候補は空で何も記憶しない", async () => {
		const {selection, view, shown, state, setLanguage} = setup([runner("j", "judge")]);
		setLanguage(null);
		await selection.refresh(view);
		selection.remember("j");
		expect(shown).toEqual([undefined]);
		expect(selection.candidates).toEqual([]);
		expect(state.get("easy-test:runner-selection")).toBeUndefined();
	});

	test("接続の再確認を待たずに実行でき、実行中は切り替えない", async () => {
		const pending = Promise.withResolvers<CodeRunner[]>();
		const provider = mock(async (): Promise<CodeRunner[]> => [runner("j", "judge")]);
		const catalog = new RunnerCatalogService(() => [{runnersFor: provider}], ["local", "judge"], 3);
		const selection = new RunnerSelection(() => ({id: "1", label: "Java", family: "java"}), catalog, new MemoryStore());
		const view = {show: mock(() => undefined)};
		await selection.refresh(view);
		provider.mockImplementation(() => pending.promise);
		let busy = false;
		const checking = selection.recheck(view, () => busy);
		busy = true;
		await selection.ready(view);
		expect(selection.candidates[0]?.id).toBe("j");
		pending.resolve([runner("l", "local")]);
		await checking;
		expect(selection.candidates[0]?.id).toBe("j");
	});

	test("更新が重なったときは最後の結果だけ反映する", async () => {
		const {selection, view, shown} = setup([runner("j", "judge")]);
		await Promise.all([selection.refresh(view), selection.refresh(view), selection.refresh(view)]);
		expect(shown).toEqual(["j"]);
	});
});

test("未設定、送信を停止中、優先順が破損した状態を区別する", () => {
	let raw: unknown;
	const policy = runnerPolicy(() => raw);
	expect(policy().external).toBe(true);
	raw = {external: false, retry: false};
	expect(policy()).toMatchObject({external: false, retry: false});
	raw = {runnerOrder: "broken"};
	expect(policy().external).toBe(false);
	raw = {runnerOrder: "{}"};
	expect(policy().external).toBe(true);
});

describe("TestSession", () => {
	test("送信を停止した後は待機分を送らず別のサービスにも切り替えない", async () => {
		let external = true;
		const gate = Promise.withResolvers<RunResult>();
		const run = mock(() => gate.promise);
		const other = mock(ok);
		const service = new RunnerCatalogService(() => [{
			runnersFor: async () => [
				{...runner("p", "paiza"), run}, {...runner("j", "judge0"), run: other},
			]
		}], ["paiza", "judge0"], 1);
		const selection = new RunnerSelection(() => ({id: "1", family: "java", label: "Java"}), service, new MemoryStore(), {external: () => external});
		await selection.refresh({show() {}});
		const session = new TestSession(service, selection, {onBusyChange() {}, onPendingChange() {}});
		const results = [1, 2, 3].map(() => session.start(testCase, "", "p", undefined, {runGroupId: "a"}));
		external = false;
		gate.resolve({status: "IE", input: ""});
		expect((await Promise.all(results)).every(item => item.status === "CANCEL")).toBe(true);
		expect(run).toHaveBeenCalledTimes(2);
		expect(other).not.toHaveBeenCalled();
	});

	test("単一の実行先が利用制限を返したら未送信のサンプルを送らない", async () => {
		const run = mock(async () => { throw httpFailure("HTTP 429", 429); });
		const {catalog, selection, view} = setup([{...runner("p", "paiza"), run}]);
		await selection.refresh(view);
		const session = new TestSession(catalog, selection, {onBusyChange() {}, onPendingChange() {}});
		const results = await Promise.all(["1", "2", "3", "4"].map(input =>
			session.start({...testCase, input}, "", "p", undefined, {runGroupId: "g"})));
		expect(results.map(item => item.status)).toEqual(["IE", "IE", "IE", "IE"]);
		expect(run).toHaveBeenCalledTimes(2);
	});

	test("複数組と単独実行で外部サービスの枠を共有し、中止済みの待機分だけを除く", async () => {
		const gate = Promise.withResolvers<void>();
		const calls: string[] = [];
		const run = async (_source: string, input: string) => {
			calls.push(input);
			await gate.promise;
			return ok();
		};
		const {catalog, selection, view} = setup([{...runner("p", "paiza"), run}]);
		await selection.refresh(view);
		const session = new TestSession(catalog, selection, {onBusyChange() {}, onPendingChange() {}});
		const start = (input: string, id?: string) => session.start({...testCase, input}, "", "p", undefined, id ? {runGroupId: id} : {});
		const first = [start("1", "a"), start("2", "a"), start("3", "a")];
		const next = [start("4", "b"), start("5", "b"), start("6")];
		session.stop("a");
		expect((await Promise.all(first)).every(item => item.status === "CANCEL")).toBe(true);
		const started = [...calls];
		gate.resolve();
		expect((await Promise.all(next)).every(item => item.status === "AC")).toBe(true);
		expect(started).toEqual(["1", "2"]);
		expect(calls).toEqual(["1", "2", "4", "5", "6"]);
	});
	test("推し量った CE は、ほかのサンプルに使い回さない", async () => {
		const inputs: string[] = [];
		const run: CodeRunner["run"] = async (_code, input) => {
			inputs.push(input);
			return {status: "CE", input};
		};
		const runner: CodeRunner = {id: "w", kind: "wandbox", label: "w", guessesCompileError: true, run};
		const catalog = new RunnerCatalogService(() => [], ["wandbox"], 1);
		const batch = new SampleBatch();
		for (const input of ["a", "b"]) await catalog.test([runner], "w", "", {...testCase, input}, {}, batch);
		expect(inputs).toEqual(["a", "b"]);
	});

	test("全サンプルで CE は共有し、単一の実行先の IE は再試行する", async () => {
		const run = mock(async (): Promise<RunResult> => ({status: run.mock.calls.length === 1 ? "IE" : "CE", input: ""}));
		const {catalog, selection, view} = setup([{...runner("j", "judge"), run}]);
		await selection.refresh(view);
		const session = new TestSession(catalog, selection, {onBusyChange() {}, onPendingChange() {}});
		const results = await Promise.all(["a", "b", "c"].map(input => session.start({...testCase, input}, "", "j", undefined, {runGroupId: "g"})));
		expect(results.map(result => result.status)).toEqual(["CE", "CE", "CE"]);
		expect(run).toHaveBeenCalledTimes(2);
	});

	test("中止すると実行中と待機中の両方を終了し、残りを送らない", async () => {
		const run = mock(() => new Promise<RunResult>(() => {}));
		const {catalog, selection, view} = setup([{...runner("j", "judge"), run}]);
		await selection.refresh(view);
		const session = new TestSession(catalog, selection, {onBusyChange() {}, onPendingChange() {}});
		const results = ["a", "b"].map(input => session.start({...testCase, input}, "", "j", undefined, {runGroupId: "g"}));
		session.stop("g");
		expect((await Promise.all(results)).map(result => result.status)).toEqual(["CANCEL", "CANCEL"]);
		expect(run).toHaveBeenCalledTimes(1);
	});
	const testCase = {title: "Sample 1", input: "", output: "1"};
	const create = () => {
		const {catalog, selection, view} = setup([runner("j", "judge")]);
		const events: string[] = [];
		const session = new TestSession(catalog, selection, {
			onBusyChange: () => void events.push("busy"),
			onPendingChange: () => void events.push("submit"),
		});
		return {session, selection, view, events};
	};

	test("手動で選んだ実行先は、内部エラーでも他の実行先に送らず、指定を保つ", async () => {
		const calls: string[] = [];
		const manual: CodeRunner = {
			...runner("atcoder:1", "judge"), async run() {
				calls.push("manual");
				throw new Error("unavailable");
			}
		};
		const local: CodeRunner = {
			...runner("local:java", "local"), async run() {
				calls.push("local");
				return ok();
			}
		};
		const {catalog, selection, view, shown} = setup([local, manual]);
		selection.remember("atcoder:1");
		await selection.refresh(view);
		const session = new TestSession(catalog, selection, {onBusyChange() {}, onPendingChange() {}});
		expect(await session.start(testCase, "code", "atcoder:1", undefined, {})).toMatchObject({status: "IE", switched: false});
		expect(calls).toEqual(["manual", "manual", "manual"]);
		selection.select(view);
		expect(selection.explicit).toBe("atcoder:1");
		expect(shown.at(-1)).toBe("atcoder:1");
	});

	test("手動で指定した実行環境が候補に無くても、別の実行環境に替えない", async () => {
		const {selection, view, shown} = setup([runner("local:java", "local")]);
		selection.remember("atcoder:gone");
		await selection.refresh(view);
		expect(shown.at(-1)).toBe("atcoder:gone");
	});

	test("使っているライブラリが無い実行先は飛ばし、切り替えの扱いにしない", async () => {
		const without: CodeRunner = {...runner("local:a", "local"), supports: source => !source.includes("boost")};
		const {catalog, selection, view} = setup([without, runner("atcoder:1", "judge")]);
		await selection.refresh(view);
		const session = new TestSession(catalog, selection, {onBusyChange() {}, onPendingChange() {}});
		const used = async (code: string) => session.start(testCase, code, "local:a", undefined, {});
		expect(await used("boost")).toMatchObject({runnerLabel: "atcoder:1", switched: false});
		expect(await used("plain")).toMatchObject({runnerLabel: "local:a", switched: false});
		selection.remember("local:a");
		expect(await used("boost")).toMatchObject({runnerLabel: "local:a", switched: false});
	});

	test("内部エラーなら、上限の回数より多くても動く実行先が見つかるまで試す", async () => {
		const calls: string[] = [];
		const failing = (id: string, kind: CodeRunner["kind"]): CodeRunner => ({
			...runner(id, kind), async run() {
				calls.push(id);
				throw new Error("Request failed: " + id);
			}
		});
		const service = new RunnerCatalogService(() => [], ["local"], 3);
		const runners = [failing("a", "local"), failing("b", "judge"), failing("c", "godbolt"), runner("d", "paiza")];
		expect(await service.test(runners, "a", "code", testCase, {})).toMatchObject({status: "AC", switched: true, runnerLabel: "d"});
		expect(calls).toEqual(["a", "b", "c"]);
		const all = await service.test(runners.slice(0, 2), "a", "code", testCase, {});
		expect(all.status).toBe("IE");
		expect(all.error).toBe("a: Error: Request failed: a\nb: Error: Request failed: b");
	});

	test("内部エラーの記録はページを移っても残り、時間が過ぎると消える", () => {
		let now = 0;
		const state = new MemoryStore();
		const open = () => new RunnerCatalogService(() => [], ["local"], 3, undefined, () => ["local"], new RunnerFailures(state, () => now));
		const runners = [runner("judge0", "judge0"), runner("paiza:java", "paiza")];
		new RunnerFailures(state, () => now).add("judge0");
		expect(open().automatic(runners, ["judge0", "paiza"]).map(({id}) => id)).toEqual(["paiza:java", "judge0"]);
		now = RETRY_AFTER_MS;
		expect(open().automatic(runners, ["judge0", "paiza"]).map(({id}) => id)).toEqual(["judge0", "paiza:java"]);
	});

	test("実行の番号は1から順に付く", () => {
		const {session} = create();
		expect([session.nextNumber(), session.nextNumber()]).toEqual([1, 2]);
	});

	test("実行を始めるたびと、実行中の件数が 0 になったときに通知を送る", async () => {
		const {session, selection, view, events} = create();
		await selection.refresh(view);
		const first = session.start(testCase, "code", "j", undefined, {});
		const second = session.start(testCase, "code", "j", undefined, {});
		expect(session.busy).toBe(true);
		await Promise.all([first, second]);
		expect(session.busy).toBe(false);
		expect(events).toEqual(["busy", "busy", "busy"]);
	});

	test("提出の予定がある間は、新しいテストを始めない", async () => {
		const {session} = create();
		let release!: (passed: boolean) => void;
		let submitted = 0;
		const first = session.testAndSubmit(() => new Promise<boolean>(resolve => void (release = resolve)), () => void submitted++);
		expect(session.submitPending).toBe(true);
		await session.testAndSubmit(async () => true, () => void submitted++);
		expect(submitted).toBe(0);
		release(true);
		await first;
		expect(submitted).toBe(1);
		expect(session.submitPending).toBe(false);
	});

	test("全問正解でなければ、提出しない", async () => {
		const {session} = create();
		let submitted = 0;
		await session.testAndSubmit(async () => false, () => void submitted++);
		expect(submitted).toBe(0);
		expect(session.submitPending).toBe(false);
	});

	test("中止すれば提出しない。中止した後の予定は妨げない", async () => {
		const {session} = create();
		let release!: (passed: boolean) => void;
		let submitted = 0;
		const first = session.testAndSubmit(() => new Promise<boolean>(resolve => void (release = resolve)), () => void submitted++);
		session.cancelSubmit();
		expect(session.submitPending).toBe(false);
		await session.testAndSubmit(async () => true, () => void submitted++);
		release(true);
		await first;
		expect(submitted).toBe(1);
	});
});
