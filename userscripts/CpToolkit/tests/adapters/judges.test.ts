import {afterEach, describe, expect, mock, test} from "bun:test";
import {AojSite} from "@adapters/judges/aoj";
import {AtCoderSite} from "@adapters/judges/atcoder";
import {CodeforcesSite, readCodeforcesSamples} from "@adapters/judges/codeforces";
import {languagesOf} from "@adapters/judges/languages";
import {LibraryCheckerSite} from "@adapters/judges/library-checker";
import {YukicoderSite} from "@adapters/judges/yukicoder";
import {parseCodeforcesContestPage} from "@adapters/page/contest-tasks";
import {createSubmissionForm} from "@adapters/page/submission-form";
import {judges} from "@catalog/judges";
import {codeToolAnchor} from "@ui/button/code-tools";
import {createFakePage, FakeHttpClient} from "../support/fakes";

const bridge = createFakePage();

const noHttp = new FakeHttpClient(() => ({status: 500, text: ""}));

test("一部の入出力欄が欠けていたら、残りを全サンプルとして返さない", async () => {
	history.replaceState(null, "", "/contests/abc1/tasks/abc1_a");
	document.body.innerHTML = '<div id="task-statement"><h3>入力例 1</h3><pre>1</pre><h3>出力例 1</h3><pre></pre><h3>入力例 2</h3><h3>出力例 2</h3><pre>42</pre></div>';
	const site = new AtCoderSite(bridge, noHttp);
	expect(await site.samples()).toEqual([]);
	document.querySelectorAll("#task-statement h3")[2]!.insertAdjacentHTML("afterend", "<pre>2</pre>");
	expect(await site.samples()).toHaveLength(2);
	document.body.innerHTML = '<div class="sample"><pre>1</pre><pre></pre></div><div class="sample"><pre>2</pre></div>';
	expect(await new YukicoderSite(bridge).samples()).toEqual([]);
	document.body.innerHTML = '<div class="sample-test"><div class="input"><pre class="content">1</pre></div><div class="output"><pre class="content"></pre></div></div>';
	for (const mobile of [true, false]) expect(readCodeforcesSamples(document, mobile)[0]?.output).toBe("");
	document.body.insertAdjacentHTML("beforeend", '<div class="sample-test"><div class="input"><pre>2</pre></div></div>');
	for (const mobile of [true, false]) expect(readCodeforcesSamples(document, mobile)).toEqual([]);
});

describe("languagesOf", () => {
	test("選択欄から言語を読み取り、空の選択肢を除く", () => {
		document.body.innerHTML = `<select>
			<option value=""></option><option value="6056"> Java 24 </option><option value="9">Whitespace</option>
		</select>`;
		expect(languagesOf(document.querySelector("select"))).toEqual([
			{id: "6056", label: "Java 24", family: "java"},
			{id: "9", label: "Whitespace", family: null},
		]);
	});
});

describe("AtCoderSite", () => {
	test("表示中の問題の選択欄だけ言語を切り替える", () => {
		document.body.innerHTML = `<div id="select-lang">
			<div><select><option value="1"></option><option value="2"></option></select></div>
			<div><select class="current"><option value="1"></option><option value="2"></option></select></div>
		</div>`;
		const changed = mock((_element: object) => undefined);
		const site = new AtCoderSite({...bridge, triggerChange: changed}, noHttp);
		site.selectLanguage("2");
		const [hidden, current] = document.querySelectorAll("select");
		expect(current?.value).toBe("2");
		expect(hidden?.value).toBe("1");
		expect(changed).toHaveBeenCalledWith(current as HTMLSelectElement);
	});

	test("サンプルを入力と出力の組にする", async () => {
		history.replaceState(null, "", "/contests/abc1/tasks/abc1_a");
		document.body.innerHTML = `<div id="task-statement">
			<div class="part io-style"><pre>N</pre></div>
			<div class="part"><section><h3>入力例 1<span class="btn-copy">Copy</span></h3><pre>1 2</pre></section></div>
			<div class="part"><section><h3>出力例 1</h3><pre>3</pre></section></div>
		</div>`;
		const samples = await new AtCoderSite(bridge, noHttp).samples();
		expect(samples).toHaveLength(1);
		expect(samples[0]).toMatchObject({title: "Sample 1", input: "1 2", output: "3"});
		expect(samples[0]?.anchors).toHaveLength(1);
		expect(samples[0]?.anchors[0]).toBe(document.querySelector(".btn-copy") ?? undefined);
	});

	test("起動時に読み取ったサンプルを使い続ける", async () => {
		history.replaceState(null, "", "/contests/abc2/tasks/abc2_a");
		document.body.innerHTML = `<div id="task-statement">
			<div class="part"><section><h3>入力例 1</h3><div class="div-btn-copy"></div><pre>1</pre></section></div>
			<div class="part"><section><h3>出力例 1</h3><div class="div-btn-copy"></div><pre>2</pre></section></div>
		</div>`;
		const site = new AtCoderSite(bridge, noHttp);
		await site.samples();
		document.querySelector("#task-statement")?.replaceChildren();
		expect(await site.samples()).toMatchObject([{input: "1", output: "2"}]);
	});

	test(".io-style の中にしかサンプルがない問題も読み取る", async () => {
		history.replaceState(null, "", "/contests/maximum-cup-2018/tasks/maximum_cup_2018_d");
		document.body.innerHTML = `<div id="task-statement"><div class="io-style"><div class="part">
			<div class="div-btn-copy"><span class="btn-copy"></span></div><pre>1</pre>
			<div class="div-btn-copy"><span class="btn-copy"></span></div><pre>2</pre>
		</div></div></div>`;
		const samples = await new AtCoderSite(bridge, noHttp).samples();
		expect(samples).toMatchObject([{input: "1", output: "2"}]);
		expect(samples[0]?.anchors).toHaveLength(1);
		expect(samples[0]?.anchors[0]).toBe(document.querySelector(".btn-copy") ?? undefined);
	});

	test.each([
		["入力例１", "出力例１"],
		["Input Example #1", "Output Example #1"],
		["Input Example1", "Output Example1"],
		["Sample Input 1", "Output for the Sample Input 1"],
		["入力例 1", "入力例 1 に対する出力例"],
	])("見出しが「%s」「%s」でも、入力と出力の組にする", async (input, output) => {
		history.replaceState(null, "", "/contests/abc3/tasks/abc3_a");
		// 先頭のコードの欄があると、見出しを読めないときの代替の読み方では組にならない
		document.body.innerHTML = `<div id="task-statement"><pre>code</pre><h3>${input}</h3><pre>1</pre><h3>${output}</h3><pre>2</pre></div>`;
		expect(await new AtCoderSite(bridge, noHttp).samples()).toMatchObject([{input: "1", output: "2"}]);
	});

	test("入出力形式の欄がない講座のページでは、本文のコードをサンプルにしない", async () => {
		history.replaceState(null, "", "/contests/abc4/tasks/abc4_a");
		document.body.innerHTML = `<div id="task-statement">
			<div class="part"><section><h3>main関数</h3><pre>int main() {}</pre></section></div>
			<div class="part"><section><h3>実行結果</h3><pre>こんにちは</pre></section></div>
		</div>`;
		expect(await new AtCoderSite(bridge, noHttp).samples()).toEqual([]);
	});

	test("整形で行ごとに分かれたサンプルは、改行を戻して読む", async () => {
		history.replaceState(null, "", "/contests/arc1/tasks/arc1_1");
		const pre = (...lines: string[]) => `<pre class="prettyprint linenums prettyprinted"><ol class="linenums">${lines.map((line) => `<li><span>${line}</span></li>`).join("")}</ol></pre>`;
		document.body.innerHTML = `<div id="task-statement"><h3>入力例 1</h3>${pre("1", "2 3")}<h3>出力例 1</h3>${pre("6")}</div>`;
		expect(await new AtCoderSite(bridge, noHttp).samples()).toMatchObject([{input: "1\n2 3\n", output: "6\n"}]);
	});

	describe("日英併記の問題ページ", () => {
		const block = (title: string, body: string) => `<div class="part"><section><h3>${title}</h3><div class="div-btn-copy"></div><pre>${body}</pre></section></div>`;
		const language = (name: string, style: string, ...parts: string[]) => `<span class="lang-${name}" style="${style}">${parts.join("")}</span>`;

		test.each([
			["日本語だけが表示されている", "", "display: none"],
			["英語だけが表示されている", "display: none", ""],
			["どちらも表示されていない(AtCoder の CSS の初期状態)", "display: none", "display: none"],
		])("%s ときも、両方の言語に実行ボタンを置く", async (_, jaStyle, enStyle) => {
			history.replaceState(null, "", "/contests/abc1/tasks/abc1_a");
			document.body.innerHTML = `<div id="task-statement"><span class="lang">
				${language("ja", jaStyle, block("入力例 1", "1"), block("出力例 1", "2"))}
				${language("en", enStyle, block("Sample Input 1", "1"), block("Sample Output 1", "2"))}
			</span></div>`;
			const samples = await new AtCoderSite(bridge, noHttp).samples();
			expect(samples).toHaveLength(1);
			expect(samples[0]).toMatchObject({title: "Sample 1", input: "1", output: "2"});
			expect(samples[0]?.anchors).toEqual([...document.querySelectorAll(".lang-ja h3, .lang-en h3")].filter((h3) => /入力例|Sample Input/.test(h3.textContent ?? "")));
		});

		test("サンプルの数が言語で違っても、ある分だけ置く", async () => {
			history.replaceState(null, "", "/contests/abc1/tasks/abc1_b");
			document.body.innerHTML = `<div id="task-statement"><span class="lang">
				${language("ja", "", block("入力例 1", "1"), block("出力例 1", "2"), block("入力例 2", "3"), block("出力例 2", "4"))}
				${language("en", "", block("Sample Input 1", "1"), block("Sample Output 1", "2"))}
			</span></div>`;
			const samples = await new AtCoderSite(bridge, noHttp).samples();
			expect(samples.map((sample) => sample.anchors.length)).toEqual([2, 1]);
		});
	});

	test("提出ページでは日英併記の問題から一言語分のサンプルを取得する", async () => {
		history.replaceState(null, "", "/contests/abc1/submit");
		document.body.innerHTML = '<select id="select-task"><option value="abc1_a" selected>A</option></select>';
		const blocks = '<div class="part"><section><pre>1</pre></section></div><div class="part"><section><pre>2</pre></section></div>'
			+ '<div class="part"><section><pre>3</pre></section></div><div class="part"><section><pre>4</pre></section></div>';
		const html = `<div id="task-statement"><span class="lang">
			<span class="lang-ja"><div class="io-style"></div>${blocks}</span><span class="lang-en"><div class="io-style"></div>${blocks}</span>
		</span></div>`;
		const http = new FakeHttpClient(() => ({status: 200, text: html}));
		const site = new AtCoderSite(bridge, http);
		const globals = globalThis as {unsafeWindow?: unknown};
		globals.unsafeWindow = {contestScreenName: "abc1"};
		try {
			const samples = await site.samples();
			await site.samples();
			expect(samples).toEqual([
				{title: "Sample 1", input: "1", output: "2", anchors: []},
				{title: "Sample 2", input: "3", output: "4", anchors: []},
			]);
			expect(http.requests).toHaveLength(1);
		} finally {
			delete globals.unsafeWindow;
		}
	});
});

describe("YukicoderSite", () => {
	const globals = globalThis as {unsafeWindow?: unknown};
	const wait = () => new Promise((resolve) => setTimeout(resolve, 10));

	afterEach(() => {
		delete globals.unsafeWindow;
	});

	/** CodeMirror と同じ場所に編集領域を置き、本体の参照を付ける。 */
	function mountEditor(initial: string) {
		const editor = {text: initial};
		const view = {
			get state() {
				return {doc: {length: editor.text.length, toString: () => editor.text}};
			},
			dispatch({changes}: {changes: {from: number; to: number; insert: string}}) {
				editor.text = editor.text.slice(0, changes.from) + changes.insert + editor.text.slice(changes.to);
			},
		};
		const content = document.createElement("div");
		content.className = "cm-content";
		Object.assign(content, {cmTile: {view}});
		const wrapper = document.createElement("div");
		wrapper.className = "cm-source-editor";
		wrapper.append(content);
		document.querySelector("#rich_source")?.after(wrapper);
		return {editor, content};
	}

	/** happy-dom は表示の有無を計算しないので、textarea が見えているかを指定して置く。 */
	function mountTextarea(visible: boolean): HTMLTextAreaElement {
		document.body.innerHTML = '<div><div id="rich_source"></div><textarea id="source"></textarea></div>';
		const textarea = document.querySelector<HTMLTextAreaElement>("#source")!;
		Object.defineProperty(textarea, "offsetParent", {value: visible ? document.body : null});
		return textarea;
	}

	test("サンプルと実行ボタンの位置を読み取る", async () => {
		document.body.innerHTML = '<div class="sample"><h5>サンプル1</h5><pre>1</pre><pre>2</pre></div>';
		const samples = await new YukicoderSite(bridge).samples();
		expect(samples[0]).toMatchObject({input: "1", output: "2"});
		expect(samples[0]?.anchors).toHaveLength(1);
		expect(samples[0]?.anchors[0]).toBe(document.querySelector("h5") ?? undefined);
	});

	test("CodeMirror のエディタからソースを読み書きする", () => {
		globals.unsafeWindow = window;
		const textarea = mountTextarea(false);
		const {editor} = mountEditor("print(1)");
		const site = new YukicoderSite(bridge);
		expect(site.sourceCode()).toBe("print(1)");
		site.setSourceCode("print(2)");
		expect(editor.text).toBe("print(2)");
		expect(textarea.value).toBe("print(2)");
	});

	test("textarea に切り替えている間は textarea から読む", () => {
		globals.unsafeWindow = window;
		const textarea = mountTextarea(true);
		mountEditor("print(1)");
		textarea.value = "print(3)";
		expect(new YukicoderSite(bridge).sourceCode()).toBe("print(3)");
	});

	test("エディタがなければ空のソースを返す", () => {
		globals.unsafeWindow = window;
		mountTextarea(false);
		expect(new YukicoderSite(bridge).sourceCode()).toBe("");
	});

	test("あとから作られたエディタの編集も知らせる", async () => {
		document.body.innerHTML = '<div><div id="rich_source"></div></div>';
		const listener = mock(() => undefined);
		new YukicoderSite(bridge).onSourceChange(listener);
		const {content} = mountEditor("");
		await wait();
		expect(listener).not.toHaveBeenCalled();
		content.append(document.createElement("div"));
		await wait();
		expect(listener).toHaveBeenCalledTimes(1);
	});
});

describe("問題の URL", () => {
	const codeforces = judges.find(({id}) => id === "codeforces")!.submission!;
	const taskAt = async (path: string, form: string): Promise<string> => {
		history.replaceState(null, "", path);
		document.body.innerHTML = form;
		const submission = await createSubmissionForm(codeforces, {judgeId: "codeforces", bridge: createFakePage(), judgeSite: async () => null});
		return submission.task().slice(location.origin.length);
	};

	test("Codeforces の問題ページの提出欄は、URL に記号を重ねない", async () => {
		const hidden = '<input type="hidden" name="submittedProblemIndex" value="A">';
		expect(await taskAt("/contest/4/problem/A", hidden)).toBe("/contest/4/problem/A");
		expect(await taskAt("/problemset/problem/4/A", hidden)).toBe("/problemset/problem/4/A");
	});

	test("Codeforces の提出ページは、選んだ問題の URL にする", async () => {
		const select = '<select name="submittedProblemIndex"><option value="B" selected>B - Exam</option></select>';
		expect(await taskAt("/contest/4/submit", select)).toBe("/contest/4/problem/B");
		expect(await taskAt("/problemset/submit", '<input name="submittedProblemCode" value="4a">')).toBe("/problemset/problem/4/A");
	});

	test("yukicoder は、問題 ID の URL でも No の URL にそろえる", () => {
		history.replaceState(null, "", "/problems/527");
		document.body.innerHTML = '<div id="content"><h3>No.9001 練習問題<button>Copy</button></h3></div>';
		expect(new YukicoderSite(bridge).taskUri()).toBe(`${location.origin}/problems/no/9001`);
	});
});

describe("CodeforcesSite", () => {
	test("問題ページで編集したコードを提出対象のファイルに反映する", async () => {
		document.body.innerHTML = '<form class="submitForm"><input name="sourceFile" type="file"></form><div id="pageContent"></div>';
		const site = new CodeforcesSite(bridge);
		const source = document.querySelector("textarea")!;
		const input = document.querySelector("input")!;
		source.value = "new solution";
		source.dispatchEvent(new Event("input", {bubbles: true}));
		expect(await input.files?.[0]?.text()).toBe(site.sourceCode());
	});

	test("行ごとに分かれたサンプルを結合する", async () => {
		document.body.innerHTML = `<form class="submitForm"></form><div id="pageContent"></div><div class="sample-test">
			<div class="input"><div class="title"><span class="input-output-copier"></span></div>
				<pre><div class="test-example-line">1</div><div class="test-example-line">2</div></pre></div>
			<div class="output"><pre>3<br></pre></div>
		</div>`;
		const samples = await new CodeforcesSite(bridge).samples();
		expect(samples[0]).toMatchObject({input: "1\n2", output: "3\n"});
	});

	test("先頭の例だけコピーのボタンが無くても、ボタンを例と組み違えず、全部の例を返す", async () => {
		document.body.innerHTML = `<form class="submitForm"></form><div id="pageContent"></div><div class="sample-test">
			<div class="input"><div class="title"></div><pre>1</pre></div><div class="output"><pre>10</pre></div>
			<div class="input"><div class="title"><span class="input-output-copier" id="second"></span></div><pre>2</pre></div><div class="output"><pre>20</pre></div>
		</div>`;
		const samples = await new CodeforcesSite(bridge).samples();
		expect(samples.map(({title, input, output}) => ({title, input, output}))).toEqual([
			{title: "Sample 1", input: "1", output: "10"},
			{title: "Sample 2", input: "2", output: "20"},
		]);
		expect(samples.map(({anchors}) => anchors)).toEqual([[], [document.getElementById("second")!]]);
	});

	test("提出欄に手を加えずに入出力例を読む", () => {
		document.body.innerHTML = `<form class="submitForm"></form><div class="sample-test">
			<div class="input"><pre>1 2</pre></div><div class="output"><pre>3</pre></div>
		</div>`;
		expect(readCodeforcesSamples()).toMatchObject([{input: "1 2", output: "3", anchors: []}]);
		expect(document.querySelector("textarea")).toBeNull();
	});

	test("コンテストのページの表から問題を順番どおりに読む", () => {
		const html = `<table class="problems"><tr><th>#</th></tr>
			<tr><td class="id"><a href="/contest/2000/problem/A"> A </a></td><td><div><div><a href="/contest/2000/problem/A">Alpha</a></div></div></td></tr>
			<tr><td class="id"><a href="/contest/2000/problem/C1">C1</a></td><td><div><div><a>Gamma</a></div></div></td></tr>
		</table>`;
		expect(parseCodeforcesContestPage(html)).toEqual([
			{url: "/contest/2000/problem/A", label: "A", name: "Alpha"},
			{url: "/contest/2000/problem/C1", label: "C1", name: "Gamma"},
		]);
	});
});

describe("AOJ", () => {
	const page = `<div class="problemBody"><h2>Sample Input 1</h2><pre>2</pre><h2>Output for the Sample Input 1</h2><pre>8</pre></div>
		<div class="wrapper"><div id="editorTop"><div class="el-select"><input value="Python"></div></div><div class="editorFooter"></div></div>`;
	const api = () => new FakeHttpClient(() => ({status: 200, text: JSON.stringify([{serial: 1, in: "2\n", out: "8\n"}])}));

	afterEach(() => {
		document.body.innerHTML = "";
		history.replaceState(null, "", "/");
	});

	test("入出力例は API から取得し、入力の見出しにボタンを置く", async () => {
		history.replaceState(null, "", "/courses/lesson/2/ITP1/1/ITP1_1_B");
		document.body.innerHTML = page;
		const http = api();
		const samples = await new AojSite(http).samples();
		expect(http.requests[0]?.url).toBe("https://judgedat.u-aizu.ac.jp/testcases/samples/ITP1_1_B");
		expect(samples.map(({input, output}) => [input, output])).toEqual([["2\n", "8\n"]]);
		expect(samples[0]?.anchors).toEqual([document.querySelector("h2")!]);
	});

	test("API が 404 なら、Copy ボタンのある講座の入出力例を読む", async () => {
		history.replaceState(null, "", "/courses/lesson/9/INFO1/4/INFO1_04_B");
		document.body.innerHTML = `<div class="problemBody"><h2>入出力例</h2>
			<h3>入力例1<button>Copy</button></h3><pre>1</pre>
			<h3>出力例1<button>Copy</button></h3><pre>Yes</pre></div>`;
		const http = new FakeHttpClient(() => ({status: 404, text: JSON.stringify([{serial: 1, in: "2", out: "No"}])}));
		const site = new AojSite(http);
		expect(await site.samples()).toMatchObject([{input: "1", output: "Yes", anchors: [document.querySelector("h3")!]}]);
	});

	test("通信に失敗したら問題文から読み、次は API から取り直す", async () => {
		history.replaceState(null, "", "/challenges/sources/volumes/0001");
		document.body.innerHTML = page;
		let offline = true;
		const http = new FakeHttpClient(() => {
			if (offline) throw new Error("offline");
			return {status: 200, text: JSON.stringify([{serial: 1, in: "3", out: "27"}])};
		});
		const site = new AojSite(http);
		expect(await site.samples()).toMatchObject([{input: "2", output: "8"}]);
		offline = false;
		expect(await site.samples()).toMatchObject([{input: "3", output: "27"}]);
	});

	test("API の応答が配列でなければ問題文から読み、入出力例が無ければ空を返す", async () => {
		history.replaceState(null, "", "/courses/lesson/2/ITP1/1/ITP1_1_A");
		document.body.innerHTML = `<div class="problemBody"><h2>Sample Input</h2><pre></pre><h2>Sample Output</h2><pre>Hello World</pre></div>`;
		const site = new AojSite(new FakeHttpClient(() => ({status: 200, text: "{}"})));
		expect(await site.samples()).toMatchObject([{input: "", output: "Hello World"}]);
		document.body.innerHTML = "";
		expect(await site.samples()).toEqual([]);
	});

	test("API に入出力例が無ければ、問題文の見出しの後の pre から読む", async () => {
		history.replaceState(null, "", "/challenges/sources/JAG/Prelim/2880");
		document.body.innerHTML = `<div class="problemBody"><h2>サンプル</h2><h3>サンプル入力 1</h3><pre>1</pre><h3>サンプル出力 1</h3><pre>Yes</pre>
			<h3>サンプル入力 2</h3><pre>2</pre><h3>サンプル出力 2</h3><pre>No</pre></div>`;
		const empty = new FakeHttpClient(() => ({status: 200, text: "[]"}));
		const samples = await new AojSite(empty).samples();
		expect(samples.map(({input, output}) => [input, output])).toEqual([["1", "Yes"], ["2", "No"]]);
		// 出力が無い例があれば、一部だけを返さない
		document.querySelector(".problemBody")!.insertAdjacentHTML("beforeend", "<h3>サンプル入力 3</h3><pre>3</pre>");
		expect(await new AojSite(empty).samples()).toEqual([]);
	});

	test("問題の番号が URL に無ければ、取得しない", async () => {
		history.replaceState(null, "", "/courses/lesson/2/ITP1/1");
		const http = api();
		expect(await new AojSite(http).samples()).toEqual([]);
		expect(http.requests).toHaveLength(0);
	});

	test("提出の詳細などで、同じ部品がコードを表示していても、エディタとして扱わない", () => {
		const target = judges.find(({id}) => id === "aoj")!.submission!;
		const found = () => [new AojSite(api()).mounts.testButtons, codeToolAnchor(target.codeTools), document.querySelector(target.editorElements.join(","))];
		// 表示の画面の上の欄には、言語の選択欄が無い
		document.body.innerHTML = `<div id="submissionDetail"><div id="editorTop"><h3>Judge ID</h3></div><div id="editor"></div><div class="editorFooter"></div></div>`;
		expect(found()).toEqual([null, null, null]);

		// 解く画面の上に重ねて表示しても、解く画面のエディタを選ぶ
		document.body.insertAdjacentHTML("beforeend", `<div id="problem">${page}</div>`);
		document.querySelector("#problem #editorTop")!.insertAdjacentHTML("afterend", '<div id="editor"></div>');
		expect(found()).toEqual(["#problem .editorFooter", "#problem #editorTop", "#problem #editor"].map((selector) => document.querySelector(selector)));
	});

	test("言語の表記は、種類を判定できる形にする", () => {
		document.body.innerHTML = page;
		const site = new AojSite(api());
		expect(site.language()).toMatchObject({id: "Python", family: "python2"});
		document.querySelector("input")!.value = "JAVA";
		expect(site.language()).toMatchObject({id: "JAVA", family: "java"});
	});
});

describe("Library Checker", () => {
	afterEach(() => {
		document.body.innerHTML = "";
	});

	test("入出力例は「#1」の見出しの後ろの2つから読み、言語は選択欄の表示から決める", async () => {
		document.body.innerHTML = `<h3>#1</h3><pre>1 2</pre><pre>3</pre>
			<div><form><div><div role="combobox">PyPy3</div><input value="pypy3"></div><div class="monaco-editor"></div>
			<div><button type="submit">提出</button></div></form></div>`;
		const site = new LibraryCheckerSite();
		expect(site.language()).toMatchObject({id: "pypy3", label: "PyPy3", family: "python3"});
		document.querySelector("input")!.value = "";
		expect(site.language()).toBeNull();
		expect(await site.samples()).toMatchObject([{title: "Sample 1", input: "1 2", output: "3"}]);
		// 見出しの中に Run ボタンを置いた後も、同じように読める
		document.querySelector("h3")!.append(Object.assign(document.createElement("button"), {textContent: "Run"}));
		expect(await site.samples()).toMatchObject([{input: "1 2", output: "3"}]);
		expect(site.mounts.testButtons).toBe(document.querySelector("form button")!.parentElement!);
	});
});

describe("アプリ内で画面が切り替わるサイト", () => {
	const globals = globalThis as {unsafeWindow?: unknown};
	const flush = () => new Promise((resolve) => setTimeout(resolve));

	afterEach(() => {
		delete globals.unsafeWindow;
		document.body.innerHTML = "";
		history.replaceState(null, "", "/");
	});

	test("AOJ はエディタを読み書きし、「Submit」だけを押し、画面と言語の変化を知らせる", async () => {
		let source = "int main() {}";
		globals.unsafeWindow = {
			document,
			ace: {edit: () => ({getValue: () => source, getSession: () => ({setValue: (value: string) => source = value})})},
		};
		const site = new AojSite(noHttp);
		const views = mock(), edits = mock(), languages = mock();
		site.onViewChange(views);
		site.onSourceChange(edits);
		site.onLanguageChange(languages);
		expect(views).not.toHaveBeenCalled();

		document.body.innerHTML = `<div id="editorTop"><div class="el-select"><input></div></div><div id="editor"><textarea></textarea></div><li class="el-select-dropdown__item">JAVA</li>
			<div class="editorFooter"><button class="submitBtn">Sign In</button><button class="submitBtn">Submit</button></div>`;
		await flush();
		expect(views).toHaveBeenCalledTimes(1);
		expect(site.mounts.testButtons).toBe(document.querySelector(".editorFooter"));
		expect(site.languages()).toEqual([]);
		const clicked: string[] = [];
		document.addEventListener("click", (event) => clicked.push((event.target as Element).textContent!), {once: true});
		site.submit();
		expect(clicked).toEqual(["Submit"]);

		expect(site.sourceCode()).toBe("int main() {}");
		site.setSourceCode("fn main() {}");
		expect(source).toBe("fn main() {}");
		document.querySelector("textarea")!.dispatchEvent(new Event("input", {bubbles: true}));
		document.querySelector("input")!.value = "JAVA";
		document.querySelector("li")!.click();
		await flush();
		expect(edits).toHaveBeenCalledTimes(1);
		expect(languages).toHaveBeenCalledTimes(1);
		// 言語の復元では選択肢をクリックせず、エディタが描き直される。
		document.querySelector("input")!.value = "C++23";
		document.querySelector("#editor")!.append(document.createElement("div"));
		await flush();
		expect(languages).toHaveBeenCalledTimes(2);
	});

	test("Library Checker は提出欄のエディタを読み書きし、画面の変化を知らせる", async () => {
		let source = "print()";
		document.body.innerHTML = `<form><div class="monaco-editor"></div><button type="submit">提出</button></form>`;
		const editorElement = document.querySelector<HTMLElement>(".monaco-editor")!;
		const editor = (readOnly: boolean, element: HTMLElement) => ({
			getModel: () => ({getValue: () => source, setValue: (value: string) => source = value}),
			getRawOptions: () => ({readOnly}),
			getDomNode: () => element,
		});
		// 読み取り専用の表示と、提出欄の外のエディタは使わない
		globals.unsafeWindow = {monaco: {editor: {getEditors: () => [editor(true, editorElement), editor(false, editorElement)]}}};
		const site = new LibraryCheckerSite();
		const views = mock();
		site.onViewChange(views);
		expect(views).toHaveBeenCalledTimes(1);
		expect(site.sourceCode()).toBe("print()");
		site.setSourceCode("pass");
		expect(source).toBe("pass");

		const submit = mock((event: Event) => event.preventDefault());
		document.querySelector("form")!.addEventListener("submit", submit);
		site.submit();
		expect(submit).toHaveBeenCalledTimes(1);

		const edits = mock(), selections = mock();
		site.onSourceChange(edits);
		site.onLanguageChange(selections);
		document.querySelector(".monaco-editor")!.dispatchEvent(new Event("keyup", {bubbles: true}));
		document.body.insertAdjacentHTML("beforeend", `<ul><li role="option">C++</li></ul>`);
		document.querySelector("li")!.click();
		await flush();
		expect(edits).toHaveBeenCalledTimes(1);
		expect(selections).toHaveBeenCalledTimes(1);
		expect(site.languages()).toEqual([]);
		document.querySelector("form")!.insertAdjacentHTML("afterbegin", `<div><div role="combobox">C++</div><input value="cpp"></div>`);
		expect(site.languages()).toMatchObject([{id: "cpp"}]);
		document.body.innerHTML = "";
		await flush();
		expect(views).toHaveBeenCalledTimes(2);
		expect(site.mounts).toEqual({testButtons: null, results: null});
	});
});
