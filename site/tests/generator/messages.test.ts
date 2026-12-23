import {expect, test} from "bun:test";
import {messagesOf} from "../../generator/messages";

test("ページの一覧の名前では、英数字で終わる名前の後ろにだけ空白を入れる", () => {
	const {pagesOf} = messagesOf("ja");
	expect([pagesOf("CP Toolkit"), pagesOf("データ構造")]).toEqual(["CP Toolkit のページ", "データ構造のページ"]);
});
