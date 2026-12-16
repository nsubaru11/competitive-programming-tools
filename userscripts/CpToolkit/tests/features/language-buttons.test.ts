import {beforeEach, describe, expect, test} from "bun:test";
import type {JudgeLanguage} from "@domain/execution/result";
import type {JudgeSite, LanguagePicker} from "@application/ports/judge-site";
import yukicoder from "@data/judges/yukicoder.yaml";
import aoj from "@data/judges/aoj.yaml";
import {languageButtons} from "@features/language-buttons/index";
import {createFakeServices, MemoryStore} from "../support/fakes";

const java: JudgeLanguage = {id: "1", label: "Java 24", family: "java"};
const python: JudgeLanguage = {id: "2", label: "Python 3", family: "python3"};
const STORAGE_KEY = "language-buttons:pinned";

function createSite(initial: readonly JudgeLanguage[] = [java, python]) {
	let languages = initial;
	let current: JudgeLanguage | null = java;
	let onLanguageChange = (): void => undefined;
	const site: JudgeSite = {
		id: "atcoder",
		mounts: {testButtons: null, results: null},
		taskUri: () => "",
		languages: () => languages,
		language: () => current,
		selectLanguage(id) {
			current = languages.find((language) => language.id === id) ?? null;
			onLanguageChange();
		},
		onLanguageChange(listener) {
			onLanguageChange = listener;
		},
		onSourceChange: () => undefined,
		sourceCode: () => "",
		setSourceCode: () => undefined,
		submit: () => undefined,
		samples: async () => [],
	};
	return {
		site,
		switchTask(next: readonly JudgeLanguage[]) {
			languages = next;
			onLanguageChange();
		},
	};
}

async function start(site: JudgeSite, state = new MemoryStore()) {
	await languageButtons.run(undefined, createFakeServices({judgeSite: async () => site, state}));
	return state;
}

const languageButton = (label: string) => [...document.querySelectorAll("#select-lang button")].find(({textContent}) => textContent === label) as HTMLButtonElement | undefined;
const configButton = () => document.querySelector("#select-lang .cp-gear")?.parentElement as HTMLButtonElement;
const checkboxes = () => [...document.body.children]
	.flatMap((element) => [...element.shadowRoot?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]') ?? []]);

beforeEach(() => {
	document.body.innerHTML = '<div id="select-lang"></div>';
});

describe("languageButtons", () => {
	test("選んだ言語だけをボタンにし、選択中の言語を強調する", async () => {
		await start(createSite().site, seeded([java.id, python.id]));
		expect(languageButton("Java 24")?.classList.contains("btn-success")).toBe(true);
		expect(languageButton("Python 3")?.classList.contains("btn-default")).toBe(true);
	});

	test("ボタンを押すと言語を切り替える", async () => {
		await start(createSite().site, seeded([python.id]));
		languageButton("Python 3")?.click();
		expect(languageButton("Python 3")?.classList.contains("btn-success")).toBe(true);
	});

	test("設定画面で選ぶとボタンが増え、保存される", async () => {
		const state = await start(createSite().site);
		expect(languageButton("Python 3")).toBeUndefined();
		configButton().click();
		const [, checkbox] = checkboxes();
		if (!checkbox) throw new Error("checkbox not found");
		checkbox.checked = true;
		checkbox.dispatchEvent(new Event("change"));
		expect(languageButton("Python 3")).toBeDefined();
		expect(state.get(STORAGE_KEY)).toEqual([python.id]);
	});

	test("言語が減った問題でも、選択は残す", async () => {
		const {site, switchTask} = createSite();
		const state = await start(site, seeded([java.id, python.id]));
		switchTask([java]);
		expect(languageButton("Python 3")).toBeUndefined();
		configButton().click();
		const [checkbox] = checkboxes();
		if (!checkbox) throw new Error("checkbox not found");
		checkbox.checked = false;
		checkbox.dispatchEvent(new Event("change"));
		expect(state.get(STORAGE_KEY)).toEqual([python.id]);
	});

	test("壊れた保存値では何も表示しない", async () => {
		const state = new MemoryStore();
		state.set(STORAGE_KEY, "broken");
		await start(createSite().site, state);
		expect(languageButton("Java 24")).toBeUndefined();
	});

	test("AtCoder 以外は選択欄の後ろにボタンを置き、保存先をサイトごとに分ける", async () => {
		document.body.innerHTML = '<div><select></select></div>';
		const anchor = document.querySelector("select")!;
		let current = java.id;
		let report = (): void => undefined;
		const picker: LanguagePicker = {
			anchor,
			languages: () => [java, python],
			selectedId: () => current,
			select(id) {
				current = id;
				report();
			},
		};
		const state = new MemoryStore();
		state.set(`${STORAGE_KEY}:yukicoder`, [python.id]);
		await languageButtons.run(undefined, createFakeServices({
			judge: yukicoder,
			state,
			watchLanguagePicker: (listener) => {
				report = () => listener(picker);
				report();
				return () => undefined;
			},
		}));
		const bar = anchor.nextElementSibling;
		const button = [...bar?.querySelectorAll("button") ?? []].find(({textContent}) => textContent === "Python 3");
		expect(button?.classList.contains("btn-default")).toBe(true);
		button?.click();
		expect(bar?.querySelector(".btn-success")?.textContent).toBe("Python 3");
		// 同じ内容を知らせても、ボタンは作り直さない
		const first = bar?.firstElementChild;
		report();
		expect(bar?.firstElementChild).toBe(first!);
	});

	test("AOJ は標準の選択欄とボタンで選んだ言語を、選択欄ができたときだけ復元する", async () => {
		const state = new MemoryStore();
		state.set(`${STORAGE_KEY}:aoj`, [java.id, python.id]);
		let current: string | null = java.id;
		let report = (): void => undefined;
		const mount = async (languages = [java, python]) => {
			const anchor = document.createElement("div");
			document.body.replaceChildren(anchor);
			const picker: LanguagePicker = {
				anchor, inside: true, languages: () => languages, selectedId: () => current,
				select(id) { current = id; },
			};
			await languageButtons.run(undefined, createFakeServices({
				judge: aoj, state, watchLanguagePicker(listener) {
					report = () => listener(picker);
					report();
					return () => undefined;
				},
			}));
		};
		await mount();
		current = python.id;
		report();
		current = java.id;
		await mount([java]);
		expect(current).toBe(java.id);
		current = null;
		await mount();
		current = java.id;
		report();
		expect(current).toBe(python.id);
		report();
		document.querySelector<HTMLButtonElement>(".cp-language-bar button")!.click();
		// 描き直しの通知より先に再読み込みしても、ボタンで選んだ言語を使う。
		expect(current).toBe(java.id);
		current = python.id;
		await mount();
		expect(current).toBe(java.id);
	});

	test("言語の選択欄がないページでは何もしない", async () => {
		document.body.replaceChildren();
		await start(createSite().site);
		expect(document.body.childElementCount).toBe(0);
	});
});

function seeded(ids: readonly string[]): MemoryStore {
	const state = new MemoryStore();
	state.set(STORAGE_KEY, ids);
	return state;
}
