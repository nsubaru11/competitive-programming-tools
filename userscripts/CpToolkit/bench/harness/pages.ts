import {OFFLINE_PAGES} from "./offline.ts";

// 公開サイトから録画するページ。
export const PUBLIC_PAGES: Record<string, string> = {
	top: "https://atcoder.jp/?lang=ja",
	contests: "https://atcoder.jp/contests/?lang=ja",
	contest: "https://atcoder.jp/contests/abc400?lang=ja",
	tasks: "https://atcoder.jp/contests/abc400/tasks?lang=ja",
	task: "https://atcoder.jp/contests/abc400/tasks/abc400_c?lang=ja",
	horizon: "https://atcoder.jp/contests/abc239/tasks/abc239_a?lang=ja",
	editorial: "https://atcoder.jp/contests/abc400/editorial?lang=ja",
	user: "https://atcoder.jp/users/tourist?lang=ja",
	history: "https://atcoder.jp/users/tourist/history?lang=ja",
	tessoku: "https://atcoder.jp/contests/tessoku-book/tasks?lang=ja",
};
const EXACT_MATCH_PAGES: Record<string, string> = {
	"contests-exact": "https://atcoder.jp/contests/",
	"tasks-exact": "https://atcoder.jp/contests/abc400/tasks",
	"tessoku-exact": "https://atcoder.jp/contests/tessoku-book/tasks",
};
const exactKey: Record<string, string> = {contests: "contests-exact", tasks: "tasks-exact", tessoku: "tessoku-exact"};
export const EQUIVALENT_PUBLIC_PAGES = Object.keys(PUBLIC_PAGES).map((key) => exactKey[key] ?? key);
export const PAGES: Record<string, string> = {...PUBLIC_PAGES, ...EXACT_MATCH_PAGES, ...OFFLINE_PAGES};
export const PAGE_NAMES: Record<string, string> = {
	top: "AtCoder トップ", contests: "コンテスト一覧", contest: "ABC400 トップ", tasks: "ABC400 問題一覧",
	task: "ABC400 C", horizon: "ABC239 A", editorial: "ABC400 解説一覧", user: "ユーザーページ",
	history: "コンテスト成績表", tessoku: "鉄則本の問題一覧", "contests-exact": "コンテスト一覧",
	"tasks-exact": "ABC400 問題一覧", "tessoku-exact": "鉄則本の問題一覧",
};

// どの条件でも外す第三者の計測・広告。ばらつきの元になる
export const BLOCK = /googletagmanager|google-analytics|doubleclick|googlesyndication|adservice|platform\.twitter|facebook|hatena|pocket|yjtag|clarity\.ms/;
