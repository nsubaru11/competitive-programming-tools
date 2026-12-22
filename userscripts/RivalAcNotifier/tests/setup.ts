import {beforeEach} from "bun:test";
import {GlobalRegistrator} from "@happy-dom/global-registrator";

const INITIAL_URL = "https://atcoder.jp/contests/abc350/tasks/abc350_a";

GlobalRegistrator.register({url: INITIAL_URL});

// 前のテストの DOM、保存した値、URL を持ち越さない
beforeEach(() => {
	document.head.replaceChildren();
	document.body.replaceChildren();
	localStorage.clear();
	history.replaceState(null, "", INITIAL_URL);
});
