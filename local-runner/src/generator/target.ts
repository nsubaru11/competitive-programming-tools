/** 問題の URL を、サイトと問題の識別子にする。 */

export type Site = "atcoder" | "yukicoder" | "codeforces" | "aoj" | "libraryChecker";

export type Target = {site: Site; id: string; url: string};

const PATTERNS: ReadonlyArray<{site: Site; host: string; path: RegExp; id: (match: RegExpMatchArray) => string; url: (match: RegExpMatchArray) => string}> = [
	{
		site: "atcoder", host: "atcoder.jp", path: /^\/contests\/([\w-]+)\/tasks\/(\w+)/,
		id: (m) => m[2]!, url: (m) => `https://atcoder.jp/contests/${m[1]}/tasks/${m[2]}`
	},
	{
		site: "yukicoder", host: "yukicoder.me", path: /^\/problems\/(?:(no)\/)?(\d+)/,
		id: (m) => `${m[1] ? "no" : "id"}${m[2]}`, url: (m) => `https://yukicoder.me/problems/${m[1] ? "no/" : ""}${m[2]}`
	},
	{
		site: "codeforces", host: "codeforces.com", path: /^\/(contest|gym)\/(\d+)\/problem\/(\w+)/,
		id: (m) => `${m[2]}${m[3]!.toUpperCase()}`, url: (m) => `https://codeforces.com/${m[1]}/${m[2]}/problem/${m[3]}`
	},
	{
		site: "codeforces", host: "codeforces.com", path: /^\/problemset\/problem\/(\d+)\/(\w+)/,
		id: (m) => `${m[1]}${m[2]!.toUpperCase()}`, url: (m) => `https://codeforces.com/problemset/problem/${m[1]}/${m[2]}`
	},
	{
		site: "aoj", host: "onlinejudge.u-aizu.ac.jp", path: /\/problems\/(\w+)\/?$/,
		id: (m) => m[1]!, url: (m) => `https://onlinejudge.u-aizu.ac.jp/problems/${m[1]}`
	},
	{
		site: "aoj", host: "onlinejudge.u-aizu.ac.jp", path: /^\/courses\/\w+\/\d+\/\w+\/(?:\d+|all)\/(\w+)/,
		id: (m) => m[1]!, url: (m) => `https://onlinejudge.u-aizu.ac.jp/problems/${m[1]}`
	},
	{
		site: "libraryChecker", host: "judge.yosupo.jp", path: /^\/problem\/(\w+)/,
		id: (m) => m[1]!, url: (m) => `https://judge.yosupo.jp/problem/${m[1]}`
	},
];

/** 対応する問題の URL でなければ null。 */
export function targetOf(text: string): Target | null {
	let url: URL;
	try {
		url = new URL(text);
	} catch {
		return null;
	}
	if (url.protocol !== "https:" && url.protocol !== "http:") return null;
	const host = url.hostname.replace(/^(www|m\d?|mirror)\./, "");
	// AOJ の古い URL は問題の番号を ?id= に持つ
	const id = url.searchParams.get("id");
	const path = host === "judge.u-aizu.ac.jp" && id ? `/problems/${id}` : url.pathname;
	const site = host === "judge.u-aizu.ac.jp" ? "onlinejudge.u-aizu.ac.jp" : host;
	for (const pattern of PATTERNS) {
		const match = pattern.host === site ? path.match(pattern.path) : null;
		if (match) return {site: pattern.site, id: pattern.id(match), url: pattern.url(match)};
	}
	return null;
}
