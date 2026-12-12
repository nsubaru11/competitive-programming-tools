import {afterEach, describe, expect, mock, test} from "bun:test";
import {watchSampleBlocks} from "@adapters/judges/index";
import {clearDomChanges} from "@adapters/page/dom-changes";
import type {Feature} from "@application/feature/definition";
import {sampleCopy} from "@features/sample-copy/index";
import {createFakeServices} from "../support/fakes";

const frame = () => new Promise((resolve) => setTimeout(resolve, 50));

const run = (feature: Feature, judgeId: string, write: (text: string) => void) => feature.run(undefined, createFakeServices({
	clipboard: {write},
	watchSampleBlocks: (listener) => watchSampleBlocks(judgeId, listener),
}));

const buttons = () => [...document.querySelectorAll<HTMLButtonElement>(".cp-sample-copy")];

describe("sampleCopy", () => {
	afterEach(() => {
		clearDomChanges();
		document.body.innerHTML = "";
	});

	test("AOJ は入力と出力の見出しの中にボタンを置き、その内容をコピーする", async () => {
		document.body.innerHTML = `<div class="problemBody"><h2>Sample Input 1</h2><pre>2\n</pre><h2>Output for the Sample Input 1</h2><pre>8\n</pre>
			<h2>Note</h2><pre>説明の中の pre</pre></div>`;
		const write = mock((_text: string) => undefined);
		await run(sampleCopy, "aoj", write);

		expect(buttons().map((button) => button.parentElement?.tagName)).toEqual(["H2", "H2"]);
		expect(buttons().map((button) => button.textContent)).toEqual(["Copy", "Copy"]);
		for (const button of buttons()) button.click();
		expect(write.mock.calls.map(([text]) => text)).toEqual(["2\n", "8\n"]);
		// 写した後も文字は変えない(幅が変わると隣の Run がずれる)
		expect(buttons().map((button) => [button.textContent, button.classList.contains("cp-copied")])).toEqual([["Copy", true], ["Copy", true]]);
	});

	test("yukicoder は見出しの中に置き、入力だけをコピーする", async () => {
		document.body.innerHTML = `<div class="sample"><h5>サンプル1</h5><div><h6>入力</h6><pre>3</pre><h6>出力</h6><pre>20\n</pre></div></div>`;
		const write = mock((_text: string) => undefined);
		await run(sampleCopy, "yukicoder", write);

		expect(buttons().map((button) => button.parentElement?.tagName)).toEqual(["H5"]);
		expect(buttons()[0]?.textContent).toBe("Copy");
		buttons()[0]?.click();
		expect(write.mock.calls.map(([text]) => text)).toEqual(["3\n"]);
	});

	test("Codeforces はサイトのコピーがある見出しに置き、行を改行でつないでコピーする", async () => {
		document.body.innerHTML = `<div class="sample-test"><div class="input"><div class="title">Input<div class="input-output-copier">Copy</div></div>
			<pre><div class="test-example-line">1</div><div class="test-example-line">2</div></pre></div>
			<div class="output"><div class="title">Output<div class="input-output-copier">Copy</div></div><pre>3\n</pre></div></div>`;
		const write = mock((_text: string) => undefined);
		await run(sampleCopy, "codeforces", write);

		expect(buttons().map((button) => button.textContent)).toEqual(["Copy", "Copy"]);
		for (const button of buttons()) button.click();
		expect(write.mock.calls.map(([text]) => text)).toEqual(["1\n2\n", "3\n"]);
	});

	test("Library Checker は、後から現れた入出力例にも置き、二重には置かない", async () => {
		const dispose = await run(sampleCopy, "libraryChecker", () => undefined);
		expect(buttons()).toHaveLength(0);

		document.body.innerHTML = `<h3>#1</h3><pre>1 2</pre><pre>3</pre><h3>#2</h3><pre>4 5</pre><pre>9</pre>`;
		await frame();
		await frame();
		expect(buttons().map((button) => button.parentElement?.tagName)).toEqual(["H3", "H3", "H3", "H3"]);
		expect(buttons().map((button) => button.textContent)).toEqual(["Copy input", "Copy output", "Copy input", "Copy output"]);

		// 別の問題に移ったら、新しい入出力例に置き直す
		document.body.innerHTML = `<h3>#1</h3><pre>7</pre><pre>7</pre>`;
		await frame();
		expect(buttons()).toHaveLength(2);

		dispose?.();
		expect(buttons()).toHaveLength(0);
	});
});
