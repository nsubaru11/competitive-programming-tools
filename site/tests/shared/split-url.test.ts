import {expect, test} from "bun:test";
import {splitUrl} from "@cp-tools/shared";

test("URL を、ファイルの場所、検索条件、見出しに分ける", () => {
	expect(splitUrl("a/b.md?q=x?y#c?d#e")).toEqual({path: "a/b.md", query: "?q=x?y", fragment: "#c?d#e"});
	expect(splitUrl("#a")).toEqual({path: "", query: "", fragment: "#a"});
	expect(splitUrl("a.md")).toEqual({path: "a.md", query: "", fragment: ""});
	expect(splitUrl("")).toEqual({path: "", query: "", fragment: ""});
});
