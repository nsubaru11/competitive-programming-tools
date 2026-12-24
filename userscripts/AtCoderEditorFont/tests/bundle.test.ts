import {beforeAll, describe, expect, test} from "bun:test";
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
	])("%sを受け付ける", (_title, names, expected) => {
		placeEditor(names);
		run();
		expect(families()).toBe(`${expected}, ${SITE_FONT}`);
	});
});
