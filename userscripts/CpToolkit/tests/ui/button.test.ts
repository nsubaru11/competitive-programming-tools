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

	test("後ろに並べるボタンは、先に置いても後ろになる", () => {
		for (const place of [{selector: "#tools"}, {selector: "#tools", before: true}]) {
			document.body.innerHTML = '<div><div id="tools"></div></div>';
			placeCodeTool(button("restore"), place, {last: true});
			placeCodeTool(button("comments"), place);
			const labels = [...document.querySelectorAll("button")].map(({textContent}) => textContent);
			expect(labels).toEqual(["comments", "restore"]);
		}
	});

	test("ボタンの隣に置くサイトでは、後ろに並べるボタンを親の末尾に置く", () => {
		document.body.innerHTML = '<div><button id="toggle"></button><span></span></div>';
		placeCodeTool(button("restore"), {selector: "#toggle"}, {last: true});
		placeCodeTool(button("comments"), {selector: "#toggle"});
		const parent = document.querySelector("#toggle")!.parentElement!;
		expect(parent.children[1]!.textContent).toBe("comments");
		expect(parent.lastElementChild!.textContent).toBe("restore");
	});

	test("区切るサイトでは、サイトのボタンの後ろの枠にまとめる", () => {
		document.body.innerHTML = '<div id="tools"><button>site</button></div>';
		const place = {selector: "#tools", divided: true};
		placeCodeTool(button("restore"), place, {last: true});
		placeCodeTool(button("comments"), place);
		const groups = document.querySelectorAll("#tools > [data-cp-code-group]");
		expect(groups).toHaveLength(1);
		expect(groups[0]!.previousElementSibling!.textContent).toBe("site");
		expect([...groups[0]!.children].map(({textContent}) => textContent)).toEqual(["comments", "restore"]);
	});

	test("置き場所が無ければ置かない", () => {
		document.body.innerHTML = "";
		expect(placeCodeTool(button("a"), {selector: "#editor"})).toBe(false);
		expect(document.querySelector("button")).toBeNull();
	});
});
