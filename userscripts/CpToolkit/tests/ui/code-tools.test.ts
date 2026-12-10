import {describe, expect, test} from "bun:test";
import {placeCodeTool} from "@ui/button/code-tools";

describe("placeCodeTool", () => {
	const button = (text: string) => Object.assign(document.createElement("button"), {textContent: text});

	test("エディタの前に置くサイトでは、行を1つ作って、ボタンを並べる", () => {
		document.body.innerHTML = '<form><div id="editor"></div></form>';
		const place = {selector: "#editor", before: true};
		expect(placeCodeTool(button("a"), place)).toBe(true);
		expect(placeCodeTool(button("b"), place)).toBe(true);
		expect(document.querySelectorAll("[data-cp-code-tools]")).toHaveLength(1);
		expect(document.querySelector("[data-cp-code-tools]")!.textContent).toBe("ab");
		expect(document.querySelector("#editor")!.previousElementSibling!.textContent).toBe("ab");
	});

	test("置き場所が無ければ置かない", () => {
		document.body.innerHTML = "";
		expect(placeCodeTool(button("a"), {selector: "#editor"})).toBe(false);
		expect(document.querySelector("button")).toBeNull();
	});
});
