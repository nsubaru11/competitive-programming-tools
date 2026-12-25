import {afterEach, beforeAll, describe, expect, spyOn, test} from "bun:test";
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

	/** Ace と同じように、設定画面を body の直下に足し、Font Size の次の欄を返す。 */
	async function openPanel<T extends HTMLElement = HTMLInputElement>(): Promise<T> {
		const overlay = document.createElement("div");
		overlay.innerHTML = `<div id="ace_settingsmenu"><table><tr id="size"><td><label id="fontSize-label">Font Size</label></td><td></td></tr><tr id="wrap"></tr></table></div>`;
		document.body.append(overlay);
		await settle();
		return document.querySelector<T>("#size + tr:not(#wrap) :is(input, select)")!;
	}

	function enter(input: HTMLInputElement, names: string): void {
		input.value = names;
		input.dispatchEvent(new Event("change"));
	}

	beforeAll(async () => {
		code = await Bun.file(join(import.meta.dir, "../dist/AtCoderEditorFont.user.js")).text();
	});

	test("保存してある書体を、合字を切って、元の書体より先に当てる", () => {
		const editor = placeEditor("JetBrains Mono, BIZ UDGothic");
		run();
		expect(families()).toBe(`JetBrains\\ Mono, BIZ\\ UDGothic, ${SITE_FONT}`);
		expect(css()).toContain(".ace_content { font-variant-ligatures: none; }");
		expect(editor.measured).toBe(1);
	});

	test("書体を指定していなければ、見た目を変えない", () => {
		placeEditor();
		run();
		expect(css()).toBe("");
	});

	test("エディタの無いページでは、何もしない", async () => {
		run();
		expect(document.head.childElementCount).toBe(0);
		expect(await openPanel() === null).toBe(true);
	});

	test("設定画面の欄で書体を変え、Reset で元に戻す", async () => {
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
		["英数字を元の書体のままにする、空の名前", ", Yu Gothic", String.raw`Consolas, Yu\ Gothic`],
	])("%sを受け付ける", (_title, names, expected) => {
		placeEditor(names);
		run();
		expect(families()).toBe(`${expected}, ${SITE_FONT}`);
	});

	describe("端末の書体の一覧を読めるブラウザ", () => {
		/** 名前で指定できる書体の、「;」と「W」の幅。日本語の文字があるものは、japanese を付ける。 */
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
			"Segoe UI": ["Regular"],
			"HGGothicM": ["Medium"],
			"BIZ UDGothic": ["Regular"],
		}).flatMap(([family, styles]) => styles.map(style => ({family, style})));

		/** 先に書いた書体から順に、文字のある書体で描く。形の範囲は、書体ごとに違う値にする。 */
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
		const query = (answer: () => Promise<typeof FACES>) => {
			let count = 0;
			Object.assign(window, {queryLocalFonts: () => (count++, answer())});
			return () => count;
		};
		const names = (select: HTMLSelectElement) => [...select.options].map(({textContent}) => textContent);
		const japaneseSelect = () => document.querySelectorAll<HTMLSelectElement>("#ace_settingsmenu select")[1]!;

		async function press(select: HTMLSelectElement, event: Event = new MouseEvent("mousedown", {cancelable: true})): Promise<void> {
			select.dispatchEvent(event);
			await settle();
		}

		function choose(select: HTMLSelectElement, name: string): void {
			select.value = name;
			select.dispatchEvent(new Event("change"));
		}

		afterEach(() => {
			Reflect.deleteProperty(window, "queryLocalFonts");
		});

		test("英数字には等幅の書体、日本語には日本語のある書体を、使える太さと一緒に並べる", async () => {
			placeEditor();
			query(async () => FACES);
			run();
			const select = await openPanel<HTMLSelectElement>();
			await press(select);
			expect(names(select)).toEqual(["Default", "BIZ UDGothic", "HGGothicM", "JetBrains Mono", "JetBrains Mono Light"]);
			expect(names(japaneseSelect())).toEqual(["Default", "BIZ UDGothic", "HGGothicM", "Yu Gothic", "Yu Gothic Medium"]);
		});

		test("選んだ書体をすぐに当て、もう片方の欄の書体を残す", async () => {
			const editor = placeEditor();
			query(async () => FACES);
			run();
			const select = await openPanel<HTMLSelectElement>();
			await press(select);
			choose(japaneseSelect(), "Yu Gothic Medium");
			expect(families()).toBe(`Consolas, Yu\\ Gothic\\ Medium, ${SITE_FONT}`);
			choose(select, "JetBrains Mono");
			expect(editor.getOption()).toBe("JetBrains Mono, Yu Gothic Medium");
			choose(japaneseSelect(), "");
			expect(editor.getOption()).toBe("JetBrains Mono");
			choose(select, "");
			expect(css()).toBe("");
		});

		test("一覧は開くときに1回だけ読み、端末に無い書体も今の値として残す", async () => {
			placeEditor("Fira Code, Yu Gothic, Hack");
			const count = query(async () => FACES);
			run();
			const select = await openPanel<HTMLSelectElement>();
			await press(select, new KeyboardEvent("keydown", {key: "Tab", cancelable: true}));
			expect([count(), names(select), names(japaneseSelect())]).toEqual([0, ["Default", "Fira Code"], ["Default", "Yu Gothic, Hack"]]);
			await press(select, new KeyboardEvent("keydown", {key: "ArrowDown", cancelable: true}));
			await press(japaneseSelect());
			expect([count(), select.value, japaneseSelect().value]).toEqual([1, "Fira Code", "Yu Gothic, Hack"]);
			expect(names(select)).toContain("JetBrains Mono");
		});

		test.each([
			["許可されない", () => Promise.reject(new Error("NotAllowedError"))],
			["一覧が空の", () => Promise.resolve([])],
		])("%sときは、名前を入力する欄に替える", async (_title, answer) => {
			placeEditor("Cascadia Mono");
			query(answer);
			run();
			await press(await openPanel<HTMLSelectElement>());
			expect(document.querySelectorAll("#ace_settingsmenu select")).toHaveLength(0);
			const input = document.querySelector<HTMLInputElement>("#size + tr input")!;
			expect(input.value).toBe("Cascadia Mono");
			enter(input, "JetBrains Mono");
			expect(families()).toBe(`JetBrains\\ Mono, ${SITE_FONT}`);
		});
	});
});
