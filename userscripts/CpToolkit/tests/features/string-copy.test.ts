import {describe, expect, mock, test} from "bun:test";
import {stringCopy} from "@features/string-copy/index";
import {variableHover} from "@features/variable-hover/index";
import {createFakeServices} from "../support/fakes";

describe("stringCopy", () => {
	function renderStatement(): void {
		document.body.innerHTML = `<div id="task-statement">
			<code id="number">10</code><code id="character">#</code><code id="word">Yes</code>
			<pre><code id="block">a b</code></pre>
		</div>`;
	}

	const run = async (options?: unknown) => {
		const write = mock((_text: string) => undefined);
		const dispose = await stringCopy.run(options, createFakeServices({clipboard: {write}}));
		return {write, dispose};
	};
	const element = (id: string) => document.getElementById(id)!;
	const notices = () => [...document.body.children].flatMap((node) =>
		[...(node.shadowRoot?.querySelectorAll(".toast") ?? [])].map((toast) => ({
			position: node.getAttribute("data-position"),
			title: toast.querySelector(".toast-title")?.textContent,
			detail: toast.querySelector(".toast-detail")?.textContent,
		})));
	const wrapper = (id: string) => [element(id).dataset["cpBefore"], element(id).dataset["cpAfter"]];

	test("本文を変えずに囲みを指定し、クリックで囲みごとコピーする", async () => {
		renderStatement();
		const {write} = await run();

		expect(wrapper("number")).toEqual(["", ""]);
		expect(wrapper("character")).toEqual(["'", "'"]);
		expect(wrapper("word")).toEqual(['"', '"']);
		expect(element("word").textContent).toBe("Yes");
		expect(element("block").classList.contains("cp-string")).toBe(false);
		element("word").click();
		expect(write.mock.calls).toEqual([['"Yes"']]);
		expect(notices()).toEqual([]);
	});

	test("通知を選んだ位置に表示し、インラインコードと数式のコピー結果を示す", async () => {
		renderStatement();
		document.querySelector("#task-statement")?.insertAdjacentHTML("beforeend",
			'<span class="katex-html"><span id="math" class="mord">1000000</span></span>');
		const {write, dispose} = await run({notification: "bottom-right", mathNumberFormat: "grouped"});
		element("word").click();
		element("math").click();
		expect(write.mock.calls).toEqual([['"Yes"'], ["1_000_000"]]);
		const title = createFakeServices().translate("stringCopy.copied");
		expect(notices()).toEqual([
			{position: "bottom-right", title, detail: '"Yes"'},
			{position: "bottom-right", title, detail: "1_000_000"},
		]);
		dispose?.();
	});

	test("カスタムの前後の文字列は、種類ごとに指定できる", async () => {
		renderStatement();
		const {write} = await run({
			stringStyle: "custom", stringBefore: "「", stringAfter: "」",
			characterStyle: "custom", characterBefore: "<", characterAfter: ">",
		});
		element("word").click();
		element("character").click();

		expect(write.mock.calls).toEqual([["「Yes」"], ["<#>"]]);
		expect(wrapper("number")).toEqual(["", ""]);
	});

	test("廃止した設定が保存済みでもコピーし、無効化すると囲みとコピーを解除する", async () => {
		renderStatement();
		const {write, dispose} = await run({clickToCopy: false});
		element("word").click();
		expect(write.mock.calls).toEqual([['"Yes"']]);
		dispose?.();
		element("word").click();
		expect(write).toHaveBeenCalledTimes(1);

		expect(element("word").classList.length).toBe(0);
		expect(wrapper("word")).toEqual([undefined, undefined]);
	});
	test("KaTeX の通常クリックでコピーし、Shift＋クリックで強調を固定・解除する", async () => {
		const digits = [..."12800000"].map((digit, i) => `<span id="digit-${i}" class="mord">${digit}</span>`).join("");
		document.body.innerHTML = `<div id="task-statement"><span class="katex"><span class="katex-html">
			<span class="mord sqrt"><span class="mord"><span id="variable" class="mord mathnormal">x</span>
			<span class="mopen">(</span>${digits}<span class="mbin">+</span><span class="mord mathnormal">x</span>
			<span class="mclose">)</span></span></span></span></span></div>`;
		const stopHighlight = await variableHover.run({}, createFakeServices());
		const {write, dispose} = await run();
		const shiftClick = () => element("variable").dispatchEvent(new MouseEvent("click", {bubbles: true, shiftKey: true}));
		for (let i = 0; i < 8; i++) {
			element(`digit-${i}`).getBoundingClientRect = () => new DOMRect(10 + 8 * i, 20, 8, 14);
		}
		element("digit-4").click();
		const frame = document.querySelector<HTMLElement>(".cp-math-copied");
		expect(frame?.style.left).toBe("10px");
		expect(frame?.style.width).toBe("64px");
		expect(document.querySelectorAll(".mord.cp-string-copied")).toHaveLength(0);
		element("variable").click();
		expect(document.querySelectorAll(".cp-math-copied")).toHaveLength(1);
		expect(document.querySelectorAll(".cp-variable-pinned")).toHaveLength(0);
		shiftClick();
		expect(document.querySelectorAll(".cp-variable-pinned")).toHaveLength(2);
		shiftClick();
		expect(document.querySelectorAll(".cp-variable-pinned")).toHaveLength(0);
		expect(write.mock.calls).toEqual([["12800000"], ["x"]]);
		stopHighlight?.();
		dispose?.();
		expect(document.querySelector(".cp-math-copied")).toBeNull();
		element("variable").click();
		expect(write).toHaveBeenCalledTimes(2);
	});


	test("KaTeX の strut に続く単項負号を含めてコピーする", async () => {
		document.body.innerHTML = `<div id="task-statement"><span class="katex-html">
			<span class="base"><span class="strut"></span><span id="unary" class="mord">−</span><span id="negative" class="mord">1</span><span class="mord">2</span><span class="mord">3</span></span>
			<span class="base"><span class="strut"></span><span class="mord mathnormal">x</span><span class="mbin">−</span></span>
			<span class="base"><span class="strut"></span><span id="positive" class="mord">1</span><span class="mord">2</span><span class="mord">3</span></span>
			</span></div>`;
		const {write, dispose} = await run();
		element("negative").click();
		element("unary").click();
		element("positive").click();
		expect(write.mock.calls).toEqual([["-123"], ["-123"], ["123"]]);
		dispose?.();
	});

	test("別々の要素に描かれた負号、先頭の小数点、累乗をまとめてコピーする", async () => {
		document.body.innerHTML = `<div id="task-statement"><span class="katex-html">
			<span class="base"><span class="strut"></span><span class="mord">−</span>
				<span id="point" class="mord">.</span><span id="fraction" class="mord">5</span></span>
			<span class="base"><span class="strut"></span><span id="power-sign" class="mord">−</span>
				<span class="mord"><span id="other-base" class="mord">2</span><span class="msupsub"><span class="mord">2</span></span></span></span>
			<span class="base"><span class="strut"></span><span class="mord">−</span><span class="mord">1</span>
				<span class="mord"><span id="ten-base" class="mord">0</span><span class="msupsub"><span class="mord">2</span></span></span></span>
			</span></div>`;
		const {write, dispose} = await run();
		element("point").click();
		element("fraction").click();
		element("power-sign").click();
		element("other-base").click();
		element("ten-base").click();
		expect(write.mock.calls).toEqual([["-0.5"], ["-0.5"], ["-2^2"], ["-2^2"], ["-100"]]);
		dispose?.();

		const custom = await run({mathNumberFormat: "scientific", otherPowerFormat: "operator"});
		element("other-base").click();
		element("ten-base").click();
		expect(custom.write.mock.calls).toEqual([["-(2**2)"], ["-1e2"]]);
		custom.dispose?.();
	});

	test("底が10の累乗を指定した形式と接尾辞でコピーする", async () => {
		document.body.innerHTML = `<div id="task-statement"><span class="katex"><span class="katex-html">
			<span id="base" class="mord">1</span><span class="mord"><span class="mord">0</span>
			<span class="msupsub"><span class="mord">1</span><span class="mord">8</span></span></span>
			</span></span></div>`;
		const defaults = await run();
		element("base").click();
		expect(defaults.write.mock.calls).toEqual([["1000000000000000000"]]);
		defaults.dispose?.();
		const formula = await run({mathNumberFormat: "math"});
		element("base").click();
		expect(formula.write.mock.calls).toEqual([["10^18"]]);
		formula.dispose?.();
		const {write, dispose} = await run({mathNumberFormat: "grouped", largeIntegerSuffix: "n"});
		element("base").click();
		expect(write.mock.calls).toEqual([["1_000_000_000_000_000_000n"]]);
		dispose?.();
		const scientific = await run({mathNumberFormat: "scientific", largeIntegerSuffix: "n"});
		element("base").click();
		expect(scientific.write.mock.calls).toEqual([["1e18"]]);
		scientific.dispose?.();
		const disabled = await run({mathNumbers: false});
		element("base").click();
		expect(disabled.write).not.toHaveBeenCalled();
		disabled.dispose?.();
	});
});
