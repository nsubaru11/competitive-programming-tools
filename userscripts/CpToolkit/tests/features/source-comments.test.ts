import {beforeEach, describe, expect, mock, spyOn, test} from "bun:test";
import {judges} from "@catalog/judges";
import type {JudgeLanguage} from "@domain/execution/result";
import {LocalRunnerClient} from "@application/execution/local-runner";
import type {CodeEditor} from "@application/ports/code-editor";
import type {JudgeSite} from "@application/ports/judge-site";
import {PastePipeline} from "@application/source/paste-pipeline";
import {SnippetStore} from "@application/source/snippet-store";
import {registerShortcut} from "@ui/shortcuts";
import {sourceComments} from "@features/source-comments/index";
import {createFakePage, createFakeServices, FakeHttpClient, MemoryStore} from "../support/fakes";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const java: JudgeLanguage = {id: "1", label: "Java 24", family: "java"};
const python: JudgeLanguage = {id: "2", label: "Python 3", family: "python3"};
const ocaml: JudgeLanguage = {id: "3", label: "OCaml", family: "ocaml"};
const text: JudgeLanguage = {id: "4", label: "Text", family: "text"};

const target = {
	editor: "ace",
	editorElements: ["#editor"],
	shortcut: "Ctrl+Shift+Enter",
	submitButtons: ["#submit"],
	problemTitle: "#main-container span.h2"
} as const;
const judge = {id: "atcoder", name: "AtCoder", matches: [], routes: {}, navigationLists: [], variables: ["url", "task", "contest", "title", "date"], submission: target} as const;
const taskUrl = "https://atcoder.jp/contests/abc1/tasks/abc1_a";

const offline = new LocalRunnerClient(new FakeHttpClient(() => ({status: 500, text: ""})), () => null);

/** Java のヘッダーを返す Local Runner。 */
function runnerWithHeader(header: string | null) {
	const http = new FakeHttpClient(({body}) => {
		const {mode} = JSON.parse(String(body)) as {mode: string};
		if (mode === "status") return {status: 200, text: JSON.stringify({status: "running", version: "2.0.0"})};
		const response = mode === "list"
			? [{language: "Java", compilerName: "java", label: "Java", family: "java"}]
			: {status: "success", header};
		return {status: 200, text: JSON.stringify(response)};
	});
	return {http, client: new LocalRunnerClient(http, () => "http://localhost:8080")};
}

function createContext(localRunner: LocalRunnerClient = offline) {
	let code = "";
	let language: JudgeLanguage | null = java;
	let task = taskUrl;
	let onPaste = (_pasted: string): void => undefined;
	let onLanguageChange = (): void => undefined;
	let onViewChange = (): void => undefined;
	const editor: CodeEditor = {
		getValue: () => code,
		setValue(next) {
			code = next;
		},
		isJava: () => language === java,
		isReadOnly: () => false,
		setWritable: () => undefined,
		onPaste(listener) {
			onPaste = listener;
		},
		onChange: () => undefined,
		foldTopLevel: () => undefined,
	};
	const site = {
		id: "atcoder",
		mounts: {testButtons: null, results: null},
		taskUri: () => task,
		languages: () => [],
		language: () => language,
		selectLanguage: () => undefined,
		onLanguageChange(listener: () => void) {
			onLanguageChange = listener;
		},
		onSourceChange: () => undefined,
		onViewChange(listener: () => void) {
			onViewChange = listener;
		},
		sourceCode: () => code,
		setSourceCode(next: string) {
			code = next;
		},
		submit: mock(() => undefined),
		samples: async () => [],
	} satisfies JudgeSite;
	const editors = {locate: async () => editor};
	const state = new MemoryStore();
	const paste = new PastePipeline(editors);
	const services = {judge, judgeSite: async () => site, localRunner, page: createFakePage(), paste, state, editors};
	return {
		services,
		state,
		code: () => code,
		setCode(next: string) {
			code = next;
		},
		setTask(next: string) {
			task = next;
		},
		changeView() {
			onViewChange();
		},
		async pasteCode(pasted: string) {
			code = pasted;
			onPaste(pasted);
			await flush();
		},
		async pasteInto(result: string, pasted: string) {
			code = result;
			onPaste(pasted);
			await flush();
		},
		async changeLanguage(next: JudgeLanguage | null) {
			language = next;
			onLanguageChange();
			// Local Runner のヘッダーを付ける設定では、書き直しを待ってから確かめる
			await flush();
		},
	};
}

async function open(options?: unknown, localRunner?: LocalRunnerClient) {
	const context = createContext(localRunner);
	await sourceComments.run(options, createFakeServices(context.services));
	await flush();
	openPanel();
	return context;
}

const panelRoot = (): ShadowRoot => {
	const root = [...document.body.children].flatMap((element) => element.shadowRoot ?? []).findLast((candidate) => candidate.querySelector(".snippet-layout"));
	if (!root) throw new Error("panel is not open");
	return root;
};

const openPanel = (): void => document.querySelector<HTMLButtonElement>(".editor-buttons button")?.click();

const find = <T extends Element = HTMLElement>(selector: string): T => {
	const element = panelRoot().querySelector<T>(selector);
	if (!element) throw new Error(`not found: ${selector}`);
	return element;
};

const click = (selector: string): void => find<HTMLButtonElement>(selector).click();

/** タブを切り替える。開いているタブを押し直すと入力中の欄が戻るので、押さない。 */
function showTab(kind: "template" | "header" | "footer"): void {
	const tab = find(`[data-tab="${kind}"]`);
	if (tab.getAttribute("aria-selected") !== "true") tab.click();
}

const fields = () => ({
	textarea: find<HTMLTextAreaElement>(".snippet-text"),
	name: find<HTMLInputElement>(".snippet-name"),
	language: find<HTMLSelectElement>(".snippet-language"),
	use: find<HTMLInputElement>(".snippet-use"),
	format: find<HTMLSelectElement>(".snippet-format"),
});

/** 0 はヘッダー、1 はフッターの入力欄。 */
const slot = (index: number) => {
	showTab(index === 0 ? "header" : "footer");
	return fields();
};

function change(element: Element): void {
	element.dispatchEvent(new Event("input"));
	element.dispatchEvent(new Event("change"));
}

function type(element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string): void {
	element.value = value;
	change(element);
}

const setText = (index: number, value: string): void => type(slot(index).textarea, value);

function toggle(input: HTMLInputElement, checked: boolean): void {
	input.checked = checked;
	change(input);
}

/** テンプレートを1つ登録する。言語は今の言語になる。 */
function addTemplate(value: string, language?: string): void {
	showTab("template");
	click(".snippet-new");
	if (language) type(fields().language, language);
	type(fields().textarea, value);
}

const press = (key: string, code: string, modifiers: KeyboardEventInit): void => {
	find("dialog").dispatchEvent(new KeyboardEvent("keydown", {key, code, bubbles: true, cancelable: true, ...modifiers}));
};

/** 開いているパネルを閉じて、別の状態で作り直す。 */
async function reopen(state: MemoryStore, task = taskUrl, options?: unknown) {
	document.body.innerHTML = '<div class="editor-buttons"></div>';
	const context = createContext();
	context.setTask(task);
	await sourceComments.run(options, createFakeServices({...context.services, state}));
	await flush();
	openPanel();
	return context;
}

beforeEach(() => {
	document.body.innerHTML = '<div class="editor-buttons"></div>';
	history.replaceState(null, "", "/contests/abc1/tasks/abc1_a");
});

describe("sourceComments", () => {
	test("開くまで管理画面を作らず、開き直しても同じ画面を使う", async () => {
		const context = createContext();
		const create = spyOn(document, "createElement");
		const dialogs = () => create.mock.calls.filter(([tag]) => tag === "dialog").length;
		try {
			await sourceComments.run(undefined, createFakeServices(context.services));
			await flush();
			expect(dialogs()).toBe(0);
			openPanel();
			expect(dialogs()).toBe(1);
			find<HTMLDialogElement>("dialog").close();
			await flush();
			openPanel();
			expect(dialogs()).toBe(1);
		} finally {
			create.mockRestore();
		}
	});

	test("貼り付け、言語変更、保存はそれぞれ最新の登録内容を1回だけ読む", async () => {
		const context = await open({runnerHeader: "none"});
		setText(0, "head");
		setText(1, "end");
		const read = spyOn(context.state, "get");
		const reads = () => read.mock.calls.filter(([key]) => key === "source-comments:snippets").length;
		await context.pasteCode("code\n");
		expect(reads()).toBe(1);
		await context.changeLanguage(python);
		expect(reads()).toBe(2);
		setText(1, "new");
		expect(reads()).toBe(3);
		expect(context.code()).toBe("# head\ncode\n# new\n");
	});

	test("本文の保存と選択の変更では一覧、サイトタブ、言語の選択肢を作り直さない", async () => {
		await open();
		addTemplate("first");
		addTemplate("second");
		const first = find(".snippet-entry");
		const site = find('[data-site="atcoder"]');
		const language = fields().language.options[0];
		const format = fields().format.options[0];
		type(fields().textarea, "updated");
		expect(first.isConnected).toBe(true);
		first.click();
		expect(fields().textarea.value).toBe("first");
		expect(first.getAttribute("aria-current")).toBe("true");
		expect(first.isConnected && site.isConnected && language?.isConnected && format?.isConnected).toBe(true);
		type(fields().name, "renamed");
		expect(find(".snippet-entry-name").textContent).toBe("renamed");
	});

	test("別タブでの名前変更と使用設定の変更は、次の選択で一覧に反映する", async () => {
		const {state} = await open();
		addTemplate("first");
		addTemplate("second");
		const store = new SnippetStore(state);
		store.update((data) => ({
			...data,
			items: data.items.map((item, i) => i === 1 ? {...item, name: "updated"} : item),
			selected: {...data.selected, template: {"atcoder:java": data.items[1]!.id}},
		}));
		click(".snippet-entry");
		expect(find(".snippet-entry:has(.snippet-used) .snippet-entry-name").textContent).toBe("updated");
		expect(fields().textarea.value).toBe("first");
	});

	test("Local Runner のヘッダーを付けない設定では、問い合わせない", async () => {
		const {client, http} = runnerWithHeader("// server");
		const context = await open({runnerHeader: "none"}, client);
		await context.pasteCode("class Main {}\n");
		expect(context.code()).toBe("class Main {}\n");
		expect(http.requests).toHaveLength(0);
	});

	test("paiza では起動せず、ほかのサイトの管理画面でもタブと保存先に出さない", async () => {
		expect(sourceComments.routes).not.toContain("paiza:page");
		const judge = judges.find(({id}) => id === "paiza")!;
		const context = createContext();
		const locate = mock(context.services.editors.locate);
		await sourceComments.run(undefined, createFakeServices({...context.services, judge, editors: {locate}}));
		expect(locate).not.toHaveBeenCalled();

		await open();
		const sites = ["atcoder", "codeforces", "yukicoder", "aoj", "libraryChecker"];
		expect([...panelRoot().querySelectorAll<HTMLElement>("[data-site]")].map((tab) => tab.dataset.site)).toEqual(sites);
		expect([...find<HTMLSelectElement>(".snippet-site").options].map(({value}) => value)).toEqual(["all", ...sites]);
	});

	for (const [id, form] of [
		["atcoder", '<div class="editor-buttons"></div><button id="submit"></button>'],
		["codeforces", '<form class="submitForm"><select name="programTypeId"><option value="1">Java 24</option></select><button class="submit"></button></form>'],
		["yukicoder", '<button id="toggle_source_editor"></button><form id="submit_form"><input type="submit"></form>'],
		["aoj", '<div class="editorFooter"><button class="submitBtn"></button></div>'],
		["libraryChecker", '<form><button type="submit">Submit</button></form>'],
	] as const) {
		test(`${id} の提出欄でヘッダーとフッターを設定できる`, async () => {
			document.body.innerHTML = form;
			const judge = judges.find((item) => item.id === id)!;
			expect(sourceComments.routes.some((route) => route.startsWith(`${id}:`))).toBe(true);
			const {client, http} = runnerWithHeader("// server");
			const context = createContext(client);
			const judgeSite = mock(context.services.judgeSite);
			await sourceComments.run({runnerHeader: "above"}, createFakeServices({...context.services, judge, judgeSite}));
			await flush();
			document.querySelector<HTMLButtonElement>("button.btn-default")!.click();
			setText(0, "top");
			setText(1, "end");
			await context.pasteCode("class Main {}\n");
			expect(context.code()).toBe("// server\n\n// top\nclass Main {}\n// end\n");
			expect(http.requests.map(({body}) => JSON.parse(body!).mode)).toEqual(["list", "status", "header"]);
			if (id === "codeforces") expect(judgeSite).not.toHaveBeenCalled();
			// 問題を移るサイトでは、作り直された提出欄にボタンを置き直し、前の問題の内容を引き継がない
			if (judge.submission?.replacesEditor) {
				const button = document.querySelector("button.cp-button")!;
				document.body.innerHTML = form;
				context.setTask(`${taskUrl}_next`);
				context.setCode("class Next {}\n");
				context.changeView();
				await flush();
				expect(button.isConnected).toBe(true);
				expect(context.code()).toBe("class Next {}\n");
			}
		});
	}

	test("先頭と末尾以外の同じ文字列を設定変更で書き換えない", async () => {
		const context = await open();
		type(slot(0).format, "none");
		setText(0, "print(1)");
		await context.pasteCode("x=2\nprint(1)\nprint(x)\n");
		setText(0, "print(9)");
		expect(context.code()).toBe("print(9)\nx=2\nprint(1)\nprint(x)\n");
	});

	test("同じ先頭行の別コメントは、複数行の Runner ヘッダーと区別する", async () => {
		const context = await open({runnerHeader: "above"}, runnerWithHeader("/*\nlicense\n*/").client);
		await context.pasteCode("/*\nmy note\n*/\nclass Main {}\n");
		expect(context.code()).toBe("/*\nlicense\n*/\n\n/*\nmy note\n*/\nclass Main {}\n");
	});

	test("ヘッダー取得中に言語を変更したら元の言語のヘッダーを書かない", async () => {
		const waiting = Promise.withResolvers<void>();
		const started = Promise.withResolvers<void>();
		const client = runnerWithHeader("// old").client;
		client.header = async () => {
			started.resolve();
			await waiting.promise;
			return "// Java";
		};
		const context = await open({runnerHeader: "above"}, client);
		await context.pasteCode("print(1)");
		await started.promise;
		await context.changeLanguage(python);
		waiting.resolve();
		await flush();
		expect(context.code()).toBe("print(1)");
	});

	test("ヘッダーの両側が CRLF でも全文として扱い、再適用で重ねない", async () => {
		const context = await open();
		setText(0, "header");
		await context.pasteCode("a\r\nb\r\n");
		expect(context.code()).toBe("// header\na\nb\n");
		await context.pasteCode(context.code());
		expect(context.code()).toBe("// header\na\nb\n");
	});
	test("貼り付けたコードの先頭と末尾へ、単一行コメントを追記する", async () => {
		const context = await open();
		setText(0, "https://example.com/a\nhttps://example.com/b");
		setText(1, "footer");

		await context.pasteCode("class Main {}\n");

		expect(context.code()).toBe("// https://example.com/a\n// https://example.com/b\nclass Main {}\n// footer\n");
	});

	test("Local Runner のヘッダーを、問題ごとのヘッダーの上か下に置き、付けないこともできる", async () => {
		for (const [placement, expected] of [
			["above", "// server\n\n// task\nclass Main {}\n"],
			["below", "// task\n// server\n\nclass Main {}\n"],
			["none", "// task\nclass Main {}\n"],
		] as const) {
			document.body.innerHTML = '<div class="editor-buttons"></div>';
			const {http, client} = runnerWithHeader("// server");
			const context = await open({runnerHeader: placement}, client);
			setText(0, "task");
			await context.pasteCode("class Main {}\n");
			expect(context.code()).toBe(expected);
			if (placement === "none") expect(http.requests).toEqual([]);
		}
	});

	test("Local Runner のヘッダーで始まるコードには重ねて付けない", async () => {
		const context = await open({runnerHeader: "above"}, runnerWithHeader("// server").client);
		await context.pasteCode("// server\n\nclass Main {}\n");
		expect(context.code()).toBe("// server\n\nclass Main {}\n");
	});

	test("複数行コメントを選べる", async () => {
		const context = await open();
		type(slot(0).format, "block");
		setText(0, "header");
		await context.pasteCode("class Main {}\n");
		expect(context.code()).toBe("/*\nheader\n*/\nclass Main {}\n");
	});

	test("ヘッダーとフッターで、コメントの形式を別々に選べる", async () => {
		const context = await open();
		expect(slot(0).format.value).toBe("line");
		type(slot(0).format, "block");
		setText(0, "header");
		setText(1, "footer");
		await context.pasteCode("code\n");
		expect(context.code()).toBe("/*\nheader\n*/\ncode\n// footer\n");
	});

	test("言語を変えるとコメントの書き方も変える", async () => {
		const context = await open();
		setText(0, "header");
		setText(1, "footer");
		await context.pasteCode("code\n");

		await context.changeLanguage(python);
		expect(context.code()).toBe("# header\ncode\n# footer\n");

		await context.changeLanguage(java);
		expect(context.code()).toBe("// header\ncode\n// footer\n");
	});

	test("コメントの書き方が分からない言語へ変えたら、元のまま残して知らせる", async () => {
		const context = await open();
		setText(0, "header");
		await context.pasteCode("code\n");

		await context.changeLanguage(text);
		expect(context.code()).toBe("// header\ncode\n");
		expect(panelRoot().querySelector<HTMLElement>(".comment-warning")?.hidden).toBe(false);

		await context.changeLanguage(python);
		expect(context.code()).toBe("# header\ncode\n");
		expect(panelRoot().querySelector<HTMLElement>(".comment-warning")?.hidden).toBe(true);
	});

	test("単一行コメントのない言語では行ごとに囲む", async () => {
		const context = await open();
		await context.changeLanguage(ocaml);
		setText(0, "a\nb");
		await context.pasteCode("code\n");
		expect(context.code()).toBe("(* a *)\n(* b *)\ncode\n");
	});

	test("新規の名前と本文が空でも、言語に合わせてコメントの選択肢を切り替える", async () => {
		const {state} = await open();
		type(slot(0).language, "python3");
		expect([...fields().format.options].map(({value}) => value)).toEqual(["line", "none"]);
		type(fields().language, "java");
		expect([...fields().format.options].map(({value}) => value)).toEqual(["line", "block", "none"]);
		expect(new SnippetStore(state).read().items).toHaveLength(0);
	});

	test("コメントの選択肢は内容の言語に合わせ、まとめて囲めない言語では行ごとにする", async () => {
		const context = await open();
		const choices = () => [...slot(0).format.options].map((option) => option.textContent);
		setText(0, "header");
		type(slot(0).language, "cpp");
		type(slot(0).format, "block");
		expect(choices()).toEqual(["行ごとにコメント（//）", "全体をまとめてコメント（/* */）", "コメントにしない（書いたまま）"]);

		type(slot(0).language, "bash");
		expect(choices()).toEqual(["行ごとにコメント（#）", "コメントにしない（書いたまま）"]);
		expect(slot(0).format.value).toBe("line");

		type(slot(0).language, "java");
		expect(slot(0).format.value).toBe("block");
		await context.pasteCode("code\n");
		expect(context.code()).toBe("/*\nheader\n*/\ncode\n");
	});

	test("コメントアウトしない設定では、書いた文字列をそのまま挿入する", async () => {
		const context = await open();
		type(slot(0).format, "none");
		setText(0, "/* written by hand */");
		await context.pasteCode("code\n");
		expect(context.code()).toBe("/* written by hand */\ncode\n");

		await context.changeLanguage(python);
		expect(context.code()).toBe("/* written by hand */\ncode\n");
	});

	test("変数を問題の情報に置き換える", async () => {
		const context = await open();
		setText(0, "{url} {task} {contest} {unknown}");
		await context.pasteCode("code\n");
		expect(context.code()).toBe(`// ${taskUrl} abc1_a abc1 {unknown}\ncode\n`);
	});

	test("コードの一部の貼り付けでは挿入しない", async () => {
		const context = await open();
		setText(0, "header");
		await context.pasteInto("class Main {\n\tint x;\n}\n", "int x;");
		expect(context.code()).toBe("class Main {\n\tint x;\n}\n");
	});

	test("Windows の改行で貼り付けても全体の貼り付けと判定する", async () => {
		const context = await open();
		setText(0, "header");
		await context.pasteInto("a\nb\n", "a\r\nb\r\n");
		expect(context.code()).toBe("// header\na\nb\n");
	});

	test("同じコメントを含むコードを貼り付けても重ねない", async () => {
		const context = await open();
		setText(0, "header");
		await context.pasteCode("// header\ncode\n");
		expect(context.code()).toBe("// header\ncode\n");
	});

	test("形式を変えてから反映し直すと、前の形式のコメントを重ねずに置き換える", async () => {
		const context = await open();
		type(slot(0).format, "block");
		setText(0, "note");
		await context.pasteCode("// note\ncode\n");
		expect(context.code()).toBe("/*\nnote\n*/\ncode\n");
	});

	test("後ろに空行があっても、同じフッターを重ねない", async () => {
		const context = await open();
		setText(1, "end");
		await context.pasteCode("code\n// end\n\n");
		expect(context.code()).toBe("code\n// end\n");
	});

	test("内容を変えると、挿入した部分も書き換える", async () => {
		const context = await open();
		setText(0, "first");
		await context.pasteCode("code\n");
		setText(0, "second");
		expect(context.code()).toBe("// second\ncode\n");

		setText(0, "");
		expect(context.code()).toBe("code\n");
	});

	test("言語や使用設定を戻すと、一時的に外したヘッダーとフッターだけが復元される", async () => {
		const context = await open();
		for (const index of [0, 1]) {
			setText(index, index === 0 ? "head" : "end");
			type(fields().language, "java");
		}
		await context.pasteCode("code\n");
		await context.changeLanguage(python);
		expect(context.code()).toBe("code\n");
		await context.changeLanguage(java);
		expect(context.code()).toBe("// head\ncode\n// end\n");
		toggle(slot(0).use, false);
		expect(context.code()).toBe("code\n// end\n");
		toggle(fields().use, true);
		expect(context.code()).toBe("// head\ncode\n// end\n");
		context.setCode("// edited\ncode\n");
		await context.changeLanguage(python);
		await context.changeLanguage(java);
		expect(context.code()).toBe("// edited\ncode\n");
	});

	test("挿入した部分を編集したら、そのあとは書き換えない", async () => {
		const context = await open();
		setText(0, "header");
		await context.pasteCode("code\n");
		context.setCode("// edited\ncode\n");

		await context.changeLanguage(python);
		expect(context.code()).toBe("// edited\ncode\n");
	});

	test("使用を外している間に同じヘッダーを手で戻しても、再開時に重ねない", async () => {
		const context = await open();
		setText(0, "head");
		const code = "// head\ncode\n";
		await context.pasteCode(code);
		toggle(fields().use, false);
		context.setCode(code);
		toggle(fields().use, true);
		expect(context.code()).toBe(code);
	});

	test("挿入した部分を編集したあとに言語を切り替えて戻しても、Local Runner のヘッダーを重ねない", async () => {
		const context = await open({runnerHeader: "below"}, runnerWithHeader("// server").client);
		setText(0, "task");
		await context.pasteCode("class Main {}\n");
		expect(context.code()).toBe("// task\n// server\n\nclass Main {}\n");
		context.setCode("// edited\n// server\n\nclass Main {}\n");

		await context.changeLanguage(python);
		await flush();
		await context.changeLanguage(java);
		await flush();
		expect(context.code()).toBe("// edited\n// server\n\nclass Main {}\n");
	});

	test("言語を切り替えても、空のコードにはヘッダーを入れない", async () => {
		// 貼り付けたときは Local Runner のヘッダーが無く、あとから付けられるようになった場合
		let header: string | null = null;
		const http = new FakeHttpClient(({body}) => {
			const {mode} = JSON.parse(String(body)) as {mode: string};
			if (mode === "status") return {status: 200, text: JSON.stringify({status: "running", version: "2.0.0"})};
			const response = mode === "list"
				? [{language: "Java", compilerName: "java", label: "Java", family: "java"}]
				: {status: "success", header};
			return {status: 200, text: JSON.stringify(response)};
		});
		const context = await open({runnerHeader: "above"}, new LocalRunnerClient(http, () => "http://localhost:8080"));
		setText(0, "task");
		await context.pasteCode("class Main {}\n");
		expect(context.code()).toBe("// task\nclass Main {}\n");
		header = "// server";
		context.setCode("");
		// 空のコードでは、ヘッダーも取りに行かない(取りに行く間の提出を待たせないため)
		const headerRequests = () => http.requests.filter(({body}) => String(body).includes('"mode":"header"')).length;
		const before = headerRequests();
		for (const next of [python, java, python, java]) {
			await context.changeLanguage(next);
			await flush();
			expect(context.code()).toBe("");
		}
		expect(headerRequests()).toBe(before);
		// 改行だけのコードも空として扱う
		context.setCode("\n");
		await context.changeLanguage(python);
		await flush();
		expect(context.code()).toBe("\n");
	});

	test("ボタンで現在のコードへ反映する", async () => {
		const context = await open();
		setText(0, "header");
		context.setCode("typed\n");
		panelRoot().querySelector<HTMLButtonElement>(".modal-footer .primary")?.click();
		await flush();
		expect(context.code()).toBe("// header\ntyped\n");
	});

	test("ボタンで反映するときも Local Runner のヘッダーを付け、2回押しても重ねない", async () => {
		const context = await open({runnerHeader: "below"}, runnerWithHeader("// server").client);
		setText(0, "task");
		context.setCode("typed\n");
		for (let i = 0; i < 2; i++) {
			panelRoot().querySelector<HTMLButtonElement>(".modal-footer .primary")?.click();
			await flush();
		}
		expect(context.code()).toBe("// task\n// server\n\ntyped\n");
	});

	test("使っている内容を次の問題でも使い、ヘッダーとフッターは別々に記憶する", async () => {
		const context = await open();
		setText(0, "shared header");

		await reopen(context.state, `${taskUrl}x`);

		expect(slot(0).textarea.value).toBe("shared header");
		expect(slot(1).textarea.value).toBe("");
	});

	test("この問題だけの内容を作っても共通の内容は変わらず、戻せる", async () => {
		const context = await open();
		setText(0, "shared");
		click(".snippet-override");
		type(fields().textarea, "only here");
		await context.pasteCode("code\n");
		expect(context.code()).toBe("// only here\ncode\n");

		await reopen(context.state, `${taskUrl}x`);
		expect(slot(0).textarea.value).toBe("shared");

		await reopen(context.state);
		expect(slot(0).textarea.value).toBe("only here");
		const confirm = window.confirm;
		window.confirm = () => true;
		click(".snippet-revert");
		window.confirm = confirm;
		expect(fields().textarea.value).toBe("shared");
	});

	test("入力の途中でこの問題だけにしても、入力した内容は他の問題に残らない", async () => {
		const {state} = await open();
		setText(0, "shared");
		const {textarea} = fields();
		textarea.value = "special";
		textarea.dispatchEvent(new Event("input"));
		click(".snippet-override");
		expect(fields().textarea.value).toBe("special");
		click(".snippet-entry[data-id]");
		expect(fields().textarea.value).toBe("shared");
		await reopen(state, `${taskUrl}x`);
		expect(slot(0).textarea.value).toBe("shared");
	});

	test("別タブで削除して作り直したテンプレートに、元の編集を上書きしない", async () => {
		const {state} = await open();
		addTemplate("original");
		const store = new SnippetStore(state);
		const oldId = store.read().items[0]!.id;
		const first = fields().textarea;
		await reopen(state);
		const confirm = window.confirm;
		window.confirm = () => true;
		try {
			click(".snippet-delete");
		} finally {
			window.confirm = confirm;
		}
		addTemplate("print(42)", "python3");
		expect(store.read().items[0]!.id).not.toBe(oldId);
		type(first, "first tab");
		const saved = store.read();
		expect(saved.items.map(({text}) => text)).toEqual(["print(42)", "first tab"]);
		expect(saved.selected.template).toEqual({"atcoder:python3": saved.items[0]!.id});
	});

	test("別タブで内容が変わっていたら、編集中の内容は別に保存する", async () => {
		const {state} = await open();
		addTemplate("original");
		const first = fields().textarea;
		const status = find(".snippet-status");
		await reopen(state);
		type(fields().textarea, "second tab");
		type(first, "first tab");
		expect(status.textContent).toBe("別の項目として保存しました");
		type(first, "first tab again");
		const saved = new SnippetStore(state).read();
		expect(saved.items.map(({text}) => text)).toEqual(["second tab", "first tab again"]);
		expect(saved.selected.template["atcoder:java"]).toBe(saved.items[0]!.id);
	});

	test("複製、削除、使う内容の切り替えができる", async () => {
		const context = await open();
		setText(0, "first");
		click(".snippet-duplicate");
		type(fields().textarea, "second");
		await context.pasteCode("code\n");
		expect(context.code()).toBe("// first\ncode\n");

		toggle(fields().use, true);
		expect(context.code()).toBe("// second\ncode\n");

		const confirm = window.confirm;
		window.confirm = () => true;
		click(".snippet-delete");
		window.confirm = confirm;
		expect(panelRoot().querySelectorAll(".snippet-entry")).toHaveLength(1);
		expect(fields().textarea.value).toBe("first");
	});

	test("言語を指定した内容は、その言語で優先して使う", async () => {
		const context = await open();
		setText(0, "common");
		click(".snippet-new");
		type(fields().language, "python3");
		type(fields().textarea, "for python");
		await context.pasteCode("code\n");
		expect(context.code()).toBe("// common\ncode\n");

		await context.changeLanguage(python);
		expect(context.code()).toBe("# for python\ncode\n");
	});

	test("3.5 までのヘッダーとフッターを引き継ぐ", async () => {
		const context = createContext();
		context.state.set("source-comments:header:last", {text: "last", commentOut: true});
		context.state.set("source-comments:header:presets", [{name: "saved", text: "preset", commentOut: true}]);
		context.state.set("source-comments:footer:tasks", {[taskUrl]: {text: "task footer", commentOut: true}});
		await sourceComments.run(undefined, createFakeServices(context.services));
		await flush();
		openPanel();

		await context.pasteCode("code\n");
		expect(context.code()).toBe("// last\ncode\n// task footer\n");
		showTab("header");
		expect([...panelRoot().querySelectorAll(".snippet-entry-name")].map((entry) => entry.textContent)).toEqual(["saved", "名称未設定"]);
	});

	test("サイトの変数を置き換え、定義に無い変数は書いたまま残す", async () => {
		const context = createContext();
		document.body.insertAdjacentHTML("beforeend", '<div id="main-container"><span class="h2">A - Sum<a>Copy</a></span></div>');
		await sourceComments.run(undefined, createFakeServices(context.services));
		await flush();
		openPanel();
		setText(0, "{contest} {title} {date} {unknown}");
		await context.pasteCode("code\n");
		expect(context.code()).toMatch(/^\/\/ abc1 Sum \d{4}-\d{2}-\d{2} \{unknown\}\ncode\n$/);
		expect(find(".snippet-help").textContent).toContain("{title}（問題名）");
	});

	test("テンプレートを挿入し、ヘッダーとフッターを付ける", async () => {
		const context = await open();
		setText(0, "{task}");
		addTemplate("class Main {}");
		click(".modal-footer .primary");
		await flush();
		expect(context.code()).toBe("// abc1_a\nclass Main {}\n");
	});

	test("内容のあるエディタは、確認してから置き換える", async () => {
		const context = await open();
		addTemplate("template");
		context.setCode("typed\n");
		const confirm = window.confirm;
		window.confirm = () => false;
		click(".modal-footer .primary");
		await flush();
		expect(context.code()).toBe("typed\n");

		window.confirm = () => true;
		openPanel();
		press("Enter", "Enter", {ctrlKey: true});
		await flush();
		window.confirm = confirm;
		expect(context.code()).toBe("template\n");
	});

	test("自動挿入は空のときだけ行い、変えていなければ言語に合わせて入れ直す", async () => {
		const first = await open();
		addTemplate("java template");
		addTemplate("python template", "python3");
		toggle(find<HTMLInputElement>(".snippet-auto-insert"), true);

		const context = await reopen(first.state);
		expect(context.code()).toBe("java template\n");
		await context.changeLanguage(python);
		await flush();
		expect(context.code()).toBe("python template\n");

		context.setCode("edited\n");
		await context.changeLanguage(java);
		await flush();
		expect(context.code()).toBe("edited\n");
	});

	test("自動挿入の後で設定を変えても言語に合わせて入れ直し、手で編集した本文は残す", async () => {
		const first = await open();
		setText(0, "first");
		addTemplate("class Main {}");
		addTemplate("print(1)", "python3");
		toggle(find<HTMLInputElement>(".snippet-auto-insert"), true);
		const context = await reopen(first.state);
		setText(0, "next");
		expect(context.code()).toBe("// next\nclass Main {}\n");
		await context.changeLanguage(python);
		expect(context.code()).toBe("# next\nprint(1)\n");
		context.setCode("# next\nprint(2)\n");
		setText(0, "last");
		await context.changeLanguage(java);
		expect(context.code()).toBe("// last\nprint(2)\n");
	});

	test("自動挿入後に「コードへ反映」を押しても、本文が未編集なら言語に合わせて入れ直す", async () => {
		const first = await open();
		addTemplate("class Main {}");
		addTemplate("print(1)", "python3");
		toggle(find<HTMLInputElement>(".snippet-auto-insert"), true);
		const context = await reopen(first.state);
		setText(0, "head");
		click(".modal-footer .primary");
		await flush();
		expect(context.code()).toBe("// head\nclass Main {}\n");
		await context.changeLanguage(python);
		expect(context.code()).toBe("# head\nprint(1)\n");
	});

	test("自動挿入は、選ばなければ行わない", async () => {
		const first = await open();
		addTemplate("java template");

		const context = await reopen(first.state);
		expect(context.code()).toBe("");
	});

	test("サイトのタブで、ほかのサイトの内容を見て挿入できる", async () => {
		const context = await open();
		addTemplate("for atcoder");
		expect(find<HTMLSelectElement>(".snippet-site").value).toBe("atcoder");
		click('[data-site="codeforces"]');
		expect(panelRoot().querySelectorAll(".snippet-entry")).toHaveLength(0);
		addTemplate("for codeforces");
		expect(find<HTMLSelectElement>(".snippet-site").value).toBe("codeforces");
		click(".modal-footer .primary");
		await flush();
		expect(context.code()).toBe("for codeforces\n");
	});

	test("サイト専用の内容は、そのサイトで共通の内容より優先する", async () => {
		const context = await open();
		setText(0, "common");
		type(fields().language, "all");
		type(find<HTMLSelectElement>(".snippet-site"), "all");
		click(".snippet-new");
		type(fields().textarea, "only codeforces");
		type(find<HTMLSelectElement>(".snippet-site"), "codeforces");
		// ほかのサイト専用にすると、そのサイトのタブへ移る
		expect(find('[data-site="codeforces"]').getAttribute("aria-selected")).toBe("true");
		expect(find<HTMLButtonElement>(".modal-footer .primary").hidden).toBe(true);
		await context.pasteCode("code\n");
		expect(context.code()).toBe("// common\ncode\n");

		click('[data-site="atcoder"]');
		click(".snippet-new");
		type(fields().textarea, "only atcoder");
		await context.pasteCode("code\n");
		expect(context.code()).toBe("// only atcoder\ncode\n");
	});

	test("Ctrl+S で保存し、Alt+数字でタブを切り替える", async () => {
		const context = await open();
		press("2", "Digit2", {altKey: true});
		const {textarea} = fields();
		textarea.value = "saved by key";
		textarea.dispatchEvent(new Event("input"));
		expect(find(".snippet-status").textContent).toBe("未保存");
		press("s", "KeyS", {ctrlKey: true});
		expect(find(".snippet-status").textContent).toBe("保存済み");
		await context.pasteCode("code\n");
		expect(context.code()).toBe("// saved by key\ncode\n");
	});

	test("画面を開いている間は、ページのキー操作を実行しない", async () => {
		const handler = mock(() => true);
		const unregister = registerShortcut("Ctrl+Enter", handler, {inTextFields: true});
		await open();
		const event = () => new KeyboardEvent("keydown", {key: "Enter", code: "Enter", ctrlKey: true, bubbles: true});
		document.body.dispatchEvent(event());
		expect(handler).not.toHaveBeenCalled();
		find<HTMLDialogElement>("dialog").close();
		await flush();
		document.body.dispatchEvent(event());
		expect(handler).toHaveBeenCalledTimes(1);
		unregister();
	});

	test("閉じるときに、入力中の内容を保存する", async () => {
		const context = await open();
		const {textarea} = slot(0);
		textarea.value = "not yet saved";
		textarea.dispatchEvent(new Event("input"));
		find<HTMLDialogElement>("dialog").close();
		await flush();
		expect(textarea.value).toBe("");
		expect(panelRoot().querySelectorAll(".snippet-entry")).toHaveLength(0);
		await context.pasteCode("code\n");
		expect(context.code()).toBe("// not yet saved\ncode\n");
		openPanel();
		expect(fields().textarea.value).toBe("not yet saved");
		expect(panelRoot().querySelectorAll(".snippet-entry")).toHaveLength(1);
	});

	test("内容があるとボタンの色を変える", async () => {
		await open();
		const button = document.querySelector(".editor-buttons button");
		expect(button?.classList.contains("btn-default")).toBe(true);

		setText(1, "footer");
		expect(button?.classList.contains("btn-info")).toBe(true);
		expect(button?.classList.contains("btn-default")).toBe(false);

		setText(1, "");
		expect(button?.classList.contains("btn-default")).toBe(true);
	});

	test("書けない言語では通知でも知らせる", async () => {
		const context = await open();
		await context.changeLanguage(text);
		setText(0, "header");
		await context.pasteCode("code\n");

		// 設定のダイアログが開いている間は待たせ、閉じてから表示する
		for (const element of document.body.children) element.shadowRoot?.querySelector("dialog")?.close();
		const toasts = [...document.body.children].map((element) => element.shadowRoot?.textContent ?? "").join("");
		expect(toasts).toContain("コメントを挿入していません");
	});

	test("提出欄のないページでは何も表示しない", async () => {
		document.body.innerHTML = "";
		await open();
		expect(document.querySelector("button")).toBeNull();
	});
});
