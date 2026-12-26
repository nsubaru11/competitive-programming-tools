import {afterEach, beforeAll, describe, expect, mock, spyOn, test} from "bun:test";
import {join} from "node:path";

// ビルド済みの配布物を、Ace と AtCoder の設定画面をまねた DOM の上で実行する。先に build が必要。

const SITE_FONT = "Consolas, monospace";
const settle = () => new Promise(resolve => setTimeout(resolve, 5));

describe("配布物", () => {
	let code: string;

	/** Ace の設定の決まりをまねたエディタを、ページに置く。値は renderer に入り、editor と renderer のどちらかで値が同じなら、set を呼ばない。 */
	function placeEditor(saved?: string) {
		const element = Object.assign(document.createElement("div"), {id: "editor", env: {}});
		element.style.fontFamily = SITE_FONT;
		document.body.append(element);
		const renderer = {
			$fontFamily: saved,
			$options: {fontFamily: {set: (_names?: string): void => undefined}},
			updateFontSize: () => void editor.measured++,
		};
		const editor = {
			$fontFamily: undefined as string | null | undefined,
			measured: 0,
			renderer,
			getOption: () => renderer.$fontFamily,
			setOption(_name: string, names?: string): void {
				if (editor.$fontFamily === names || renderer.$fontFamily === names) return;
				renderer.$fontFamily = names;
				renderer.$options.fontFamily.set(names);
			},
		};
		element.env = {editor};
		return editor;
	}

	const run = (): void => void new Function(code)();
	const css = () => [...document.head.querySelectorAll("style")].map(({textContent}) => textContent).join("");
	const families = () => /font-family: (.*) !important/.exec(css())?.[1];

	/** Ace と同じように、設定画面を body の直下に足す。 */
	async function openPanel(): Promise<HTMLInputElement> {
		const overlay = document.createElement("div");
		overlay.innerHTML = `<div id="ace_settingsmenu"><table><tr id="size"><td><label id="fontSize-label">Font Size</label></td><td></td></tr><tr id="wrap"></tr></table></div>`;
		document.body.append(overlay);
		await settle();
		return document.querySelector<HTMLInputElement>("#size + tr:not(#wrap) input")!;
	}

	function enter(input: HTMLInputElement, names: string): void {
		input.value = names;
		input.dispatchEvent(new Event("change"));
	}

	beforeAll(async () => {
		code = await Bun.file(join(import.meta.dir, "../dist/AtCoderEditorFont.user.js")).text();
	});

	test("保存してあるフォントを、リガチャを切って、元のフォントより先に当てる", () => {
		const editor = placeEditor("JetBrains Mono, BIZ UDGothic");
		run();
		expect(families()).toBe(`JetBrains\\ Mono, BIZ\\ UDGothic, ${SITE_FONT}`);
		expect(css()).toContain(".ace_content { font-variant-ligatures: none; }");
		expect(editor.measured).toBe(1);
	});

	test("フォントを指定していなければ、見た目を変えない", () => {
		placeEditor();
		run();
		expect(css()).toBe("");
	});

	test("エディタの無いページでは、何もしない", async () => {
		run();
		expect(document.head.childElementCount).toBe(0);
		expect(await openPanel() === null).toBe(true);
	});

	test("設定画面の欄でフォントを変え、Reset で元に戻す", async () => {
		const editor = placeEditor("Cascadia Mono");
		run();
		const input = await openPanel();
		expect([input.value, input.placeholder]).toEqual(["Cascadia Mono", SITE_FONT]);
		enter(input, "JetBrains Mono");
		expect(families()).toBe(`JetBrains\\ Mono, ${SITE_FONT}`);
		// AtCoder の Save は getOption の値を保存し、Reset は最初の値（undefined）に戻す
		expect(editor.getOption()).toBe("JetBrains Mono");
		editor.setOption("fontFamily", undefined);
		expect(css()).toBe("");
		expect(editor.measured).toBe(3);
	});

	test("欄を空にすると元に戻し、設定画面を開き直しても欄は1つだけにする", async () => {
		placeEditor("Cascadia Mono");
		run();
		enter(await openPanel(), " ");
		expect(css()).toBe("");
		document.body.append(document.createElement("p"));
		await settle();
		expect(document.querySelectorAll("#ace_settingsmenu input")).toHaveLength(1);
		document.querySelector("#ace_settingsmenu")!.parentElement!.remove();
		expect((await openPanel()).value).toBe(" ");
	});

	test.each([
		["数字だけの語を含む名前", "M PLUS 1 Code", String.raw`M\ PLUS\ 1\ Code`],
		["数字で始まる名前", "0xProto", String.raw`\30 xProto`],
		["引用符と余分なカンマ", `"Fira Code", 'Hack',, `, String.raw`Fira\ Code, Hack`],
		["総称", "monospace", "monospace"],
		["CSS の区切りになる文字", "a; } b {", String.raw`a\;\ \}\ b\ \{`],
	])("%sを受け付ける", (_title, names, expected) => {
		placeEditor(names);
		run();
		expect(families()).toBe(`${expected}, ${SITE_FONT}`);
	});

	describe("PC のフォントの一覧を読めるブラウザ", () => {
		/** ブラウザが受け付ける名前と、「;」と「W」の幅。日本語の文字があるものは、japanese を付ける。 */
		const FONTS: Readonly<Record<string, {readonly ";": number; readonly W: number; readonly japanese?: true}>> = {
			"serif": {";": 28, W: 94, japanese: true},
			"monospace": {";": 50, W: 50, japanese: true},
			"JetBrains Mono": {";": 60, W: 60},
			"JetBrains Mono Light": {";": 60, W: 60},
			"BIZ UDGothic": {";": 50, W: 50, japanese: true},
			"Yu Gothic": {";": 24, W: 90, japanese: true},
			"Yu Gothic Medium": {";": 25, W: 91, japanese: true},
			"HGGothicM": {";": 50, W: 50, japanese: true},
			"HGGothicM Medium": {";": 50, W: 50, japanese: true},
			"Segoe UI": {";": 24, W: 90},
		};
		const FACES = Object.entries({
			"Yu Gothic": ["Bold", "Medium", "Regular"],
			"JetBrains Mono": ["Bold", "Italic", "Light", "Light Italic", "Regular"],
			"MT Extra": ["Regular"],
			"Segoe UI": ["Regular"],
			"HGGothicM": ["Medium"],
			"BIZ UDGothic": ["Regular"],
		}).flatMap(([family, styles]) => styles.map(style => ({family, style})));

		/** 先に書いたフォントから順に、文字のあるフォントで描く。形の範囲は、フォントごとに違う値にする。 */
		const canvas = {
			font: "",
			measureText(text: string) {
				const names = canvas.font.replace("100px ", "").split(",").map(name => name.trim().replaceAll("\\", ""));
				const drawn = [...text].map(char => {
					const name = names.find(family => char === "あ" ? FONTS[family]?.japanese : FONTS[family]) ?? "serif";
					return {width: char === "あ" ? 100 : FONTS[name]![char as ";" | "W"], box: Object.keys(FONTS).indexOf(name)};
				});
				const sum = (key: "width" | "box") => drawn.reduce((total, glyph) => total + glyph[key], 0);
				return {width: sum("width"), actualBoundingBoxLeft: 0, actualBoundingBoxRight: sum("box"), actualBoundingBoxAscent: 0, actualBoundingBoxDescent: 0};
			},
		};
		spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(canvas as never);

		/** PC のフォントの一覧を answer で返すブラウザにして、設定画面を開く。 */
		async function openList(saved: string, answer: () => Promise<typeof FACES> = async () => FACES) {
			const editor = placeEditor(saved);
			const queryLocalFonts = mock(answer);
			Object.assign(window, {queryLocalFonts});
			run();
			await openPanel();
			return {editor, queryLocalFonts};
		}

		const list = () => document.querySelector<HTMLElement>("#ace_settingsmenu .font-list")!;
		const selects = () => [...list().querySelectorAll("select")];
		const texts = (parent: Element) => [...parent.querySelectorAll("option")].map(({textContent}) => textContent);

		const button = (title: string, row = 0) => list().querySelectorAll<HTMLButtonElement>(`[title="${title}"]`)[row]!;

		/** フォントの一覧を読み終えるまで待つ。 */
		async function finishLoading(): Promise<void> {
			do await settle(); while (document.querySelector("progress"));
		}

		async function click(title: string, row?: number): Promise<void> {
			button(title, row).click();
			await finishLoading();
		}

		async function press(select: HTMLSelectElement, event: Event = new MouseEvent("mousedown", {cancelable: true})): Promise<boolean> {
			select.dispatchEvent(event);
			await finishLoading();
			return event.defaultPrevented;
		}

		function choose(select: HTMLSelectElement, name: string): void {
			select.value = name;
			select.dispatchEvent(new Event("change"));
		}

		afterEach(() => {
			Reflect.deleteProperty(window, "queryLocalFonts");
		});

		test("「+」で行を足し、PC のフォントを、等幅かどうかに分けて並べる", async () => {
			await openList("");
			expect(selects()).toHaveLength(0);
			await click("Add a font");
			expect([...selects()[0]!.querySelectorAll("optgroup")].map(group => [group.label, texts(group)])).toEqual([
				["Monospace", ["BIZ UDGothic", "HGGothicM", "JetBrains Mono", "JetBrains Mono Light"]],
				["Proportional", ["Segoe UI", "Yu Gothic", "Yu Gothic Medium"]],
			]);
			expect([selects()[0]!.value, texts(selects()[0]!)[0], css()]).toEqual(["", "Select…", ""]);
			choose(selects()[0]!, "JetBrains Mono");
			expect(families()).toBe(`JetBrains\\ Mono, ${SITE_FONT}`);
		});

		test("フォントを選ぶ、並べ替える、外すたびに、上の行から優先して当てる", async () => {
			const {editor} = await openList("JetBrains Mono, BIZ UDGothic");
			await click("Add a font");
			// まだ選んでいない行は、無いものとして扱う
			await click("Move up", 1);
			expect(editor.getOption()).toBe("BIZ UDGothic, JetBrains Mono");
			choose(selects()[2]!, "Yu Gothic Medium");
			expect(families()).toBe(`BIZ\\ UDGothic, JetBrains\\ Mono, Yu\\ Gothic\\ Medium, ${SITE_FONT}`);
			await click("Move down");
			expect(editor.getOption()).toBe("JetBrains Mono, BIZ UDGothic, Yu Gothic Medium");
			await click("Remove", 1);
			expect(editor.getOption()).toBe("JetBrains Mono, Yu Gothic Medium");
			await click("Remove");
			await click("Remove");
			expect([selects().length, css()]).toEqual([0, ""]);
		});

		test("一覧は開くときに1回だけ読み、PC に無いフォントも、選んである間は残す", async () => {
			const {queryLocalFonts} = await openList("Fira Code, Yu Gothic");
			const [first, second] = selects() as [HTMLSelectElement, HTMLSelectElement];
			expect(await press(first, new KeyboardEvent("keydown", {key: "Tab", cancelable: true}))).toBe(false);
			expect(queryLocalFonts).toHaveBeenCalledTimes(0);
			expect(await press(first, new KeyboardEvent("keydown", {key: "ArrowDown", cancelable: true}))).toBe(true);
			// 読んだ後は、ブラウザが一覧を開く
			expect(await press(second)).toBe(false);
			expect(queryLocalFonts).toHaveBeenCalledTimes(1);
			expect([first.value, texts(first)[0], second.value, texts(second)[0]]).toEqual(["Fira Code", "Fira Code", "Yu Gothic", "BIZ UDGothic"]);
		});

		test("読み込んでいる間は、進み具合を出し、操作を受け付けない", async () => {
			const {promise, resolve} = Promise.withResolvers<typeof FACES>();
			await openList("JetBrains Mono", () => promise);
			button("Add a font").click();
			await settle();
			const progress = list().querySelector("progress")!;
			expect([progress.hasAttribute("value"), list().inert, button("Add a font")]).toEqual([false, true, undefined as never]);
			expect(list().textContent).toContain("Loading fonts…");

			// フォントを1つ調べるたびに、休む時間が来たことにする
			const ratios: number[] = [];
			let now = 0;
			const clock = spyOn(performance, "now").mockImplementation(() => {
				ratios.push(progress.value);
				return now += 100;
			});
			resolve(FACES);
			await finishLoading();
			clock.mockRestore();
			expect(ratios).toEqual(ratios.toSorted((a, b) => a - b));
			expect(ratios.at(-1)).toBeCloseTo(5 / 6);
			expect([list().inert, button("Add a font").isConnected]).toEqual([false, true]);
			expect(selects().map(({value}) => value)).toEqual(["JetBrains Mono", ""]);
		});

		test.each([
			["許可されない", () => Promise.reject(new Error("NotAllowedError"))],
			["一覧が空の", () => Promise.resolve([])],
		])("%sときは、名前を入力する欄に替える", async (_title, answer) => {
			await openList("Cascadia Mono", answer);
			await press(selects()[0]!);
			expect(list()).toBeNull();
			const input = document.querySelector<HTMLInputElement>("#size + tr input")!;
			expect(input.value).toBe("Cascadia Mono");
			enter(input, "JetBrains Mono");
			expect(families()).toBe(`JetBrains\\ Mono, ${SITE_FONT}`);
		});
	});
});
