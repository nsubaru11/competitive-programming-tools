import {afterEach, describe, expect, test} from "bun:test";
import {watchLanguagePicker} from "@adapters/judges/language-pickers";
import {clearDomChanges} from "@adapters/page/dom-changes";
import type {LanguagePicker} from "@application/ports/judge-site";
import {createFakePage} from "../support/fakes";

const globals = globalThis as {unsafeWindow?: unknown};

function watch(judgeId: string) {
	const found: LanguagePicker[] = [];
	const stop = watchLanguagePicker(judgeId, createFakePage(), (picker) => found.push(picker));
	return {stop, latest: () => found.at(-1)};
}

afterEach(() => {
	clearDomChanges();
	delete globals.unsafeWindow;
	document.body.innerHTML = "";
});

describe("watchLanguagePicker", () => {
	test("yukicoder は標準の選択欄を読み、切り替える", () => {
		document.body.innerHTML = '<select id="lang"><option value="java">Java</option><option value="rust">Rust</option></select>';
		const {latest, stop} = watch("yukicoder");
		expect(latest()?.languages()).toEqual([expect.objectContaining({id: "java", label: "Java"}), expect.objectContaining({id: "rust", label: "Rust"})]);
		latest()?.select("rust");
		expect(document.querySelector("select")?.value).toBe("rust");
		expect(latest()?.selectedId()).toBe("rust");
		stop();
	});

	test("AOJ は選択欄の部品から一覧を読み、部品の処理で切り替える", () => {
		document.body.innerHTML = '<div class="editorHaeder" id="editorTop"><div class="el-select"><input></div></div>';
		const input = document.querySelector("input")!;
		input.value = "JAVA";
		const options = [{value: "C++", currentLabel: "C++"}, {value: "JAVA", currentLabel: "JAVA"}];
		Object.assign(document.querySelector(".el-select")!, {
			__vue__: {options, handleOptionSelect: (option: {currentLabel: string}) => { input.value = option.currentLabel; }},
		});
		globals.unsafeWindow = {document};
		const {latest, stop} = watch("aoj");
		expect(latest()?.anchor).toBe(document.querySelector(".editorHaeder")!);
		expect(latest()?.inside).toBe(true);
		expect(latest()?.selectedId()).toBe("JAVA");
		latest()?.select("C++");
		expect(latest()?.selectedId()).toBe("C++");
		stop();
	});

	test("Library Checker は部品の引数から一覧を読み、変更の処理を呼ぶ", () => {
		document.body.innerHTML = '<form><div class="MuiFormControl-root"><div><div role="combobox">Java</div><input value="java"></div></div></form>';
		const selected: string[] = [];
		const items = [{props: {value: "", children: "言語"}}, {props: {value: "cpp", children: "C++23"}}, {props: {value: "java", children: "Java"}}];
		Object.assign(document.querySelector('[role="combobox"]')!, {
			__reactFiber$test: {memoizedProps: {}, return: {memoizedProps: {children: items, onChange: ({target}: {target: {value: string}}) => selected.push(target.value)}}},
		});
		globals.unsafeWindow = {document};
		const {latest, stop} = watch("libraryChecker");
		expect(latest()?.languages()).toEqual([{id: "cpp", label: "C++23"}, {id: "java", label: "Java"}]);
		expect(latest()?.selectedId()).toBe("java");
		latest()?.select("cpp");
		expect(selected).toEqual(["cpp"]);
		stop();
	});

	test("選択欄の無いサイトとページでは知らせない", () => {
		expect(watch("atcoder").latest()).toBeUndefined();
		expect(watch("codeforces").latest()).toBeUndefined();
	});
});
