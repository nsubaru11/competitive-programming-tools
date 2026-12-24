import {beforeEach} from "bun:test";
import {GlobalRegistrator} from "@happy-dom/global-registrator";

GlobalRegistrator.register({url: "https://atcoder.jp/contests/abc350/tasks/abc350_a"});

// 前のテストの DOM と、body の監視を持ち越さない
beforeEach(() => {
	document.head.replaceChildren();
	document.body.replaceWith(document.createElement("body"));
});
