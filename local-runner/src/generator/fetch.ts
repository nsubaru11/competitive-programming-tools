/** 問題のページを取得する。 */

import {AppError} from "@cp-tools/shared";
import * as atcoder from "../cli/atcoder";
import {aojPage, atcoderPage, codeforcesPage, libraryCheckerPage, type ProblemText, type Sample, yukicoderPage} from "./pages";
import type {Target} from "./target";

// 問題文を返す API（judgeapi）は接続できないので、旧サイトのページを読む
const AOJ_PAGE = "https://judge.u-aizu.ac.jp/onlinejudge/description.jsp";
const AOJ_SAMPLES = "https://judgedat.u-aizu.ac.jp/testcases/samples";
const LC_REPOSITORY = "yosupo06/library-checker-problems";

async function aojSamples(id: string): Promise<Sample[]> {
	try {
		const cases = JSON.parse(await atcoder.httpGetText(`${AOJ_SAMPLES}/${id}`)) as Array<{in?: string; out?: string}>;
		return cases.flatMap(({in: input, out}) => typeof input === "string" ? [{input, output: out}] : []);
	} catch {
		return [];
	}
}

/** 旧サイトのページの、問題文の部分。 */
async function aojDescription(id: string): Promise<string> {
	// 日本語が無い問題は英語にする
	for (const language of ["ja", "en"]) {
		const page = await atcoder.httpGetText(`${AOJ_PAGE}?id=${id}&lang=${language}`);
		const from = page.indexOf('class="description"');
		const to = page.indexOf('class="dat"', from);
		const body = from < 0 ? "" : page.slice(from, to < 0 ? undefined : to);
		if (/<h[1-4][^>]*>/i.test(body)) return body;
	}
	throw new AppError("input", `No problem statement was found on AOJ for ${id}.`, {hint: "Check the problem ID."});
}

async function libraryChecker(id: string): Promise<ProblemText> {
	const tree = JSON.parse(await atcoder.httpGetText(`https://api.github.com/repos/${LC_REPOSITORY}/git/trees/master?recursive=1`)) as {tree: Array<{path: string}>};
	const paths = tree.tree.map(entry => entry.path);
	const info = paths.find(path => path.endsWith(`/${id}/info.toml`));
	if (!info) throw new AppError("input", `Library Checker has no problem named ${id}.`);
	const folder = info.slice(0, -"info.toml".length);
	const raw = (name: string) => atcoder.httpGetText(`https://raw.githubusercontent.com/${LC_REPOSITORY}/master/${folder}${name}`);
	const problem = libraryCheckerPage(await raw("task.md"), await raw("info.toml"));
	// 入力例は gen/example_*.in にある。出力は模範解答を動かさないと作れない
	const examples = paths.filter(path => path.startsWith(`${folder}gen/`) && /\/example[^/]*\.in$/.test(path));
	problem.samples = await Promise.all(examples.map(async path => ({input: await raw(path.slice(folder.length))})));
	return problem;
}

export async function problemText(target: Target): Promise<ProblemText> {
	return {...await read(target), fetched: true};
}

/** AtCoder は、開催中でも読めるように設定のセッションを付ける。 */
async function read(target: Target): Promise<ProblemText> {
	if (target.site === "libraryChecker") return libraryChecker(target.id);
	if (target.site === "aoj") {
		const problem = aojPage(await aojDescription(target.id));
		const samples = await aojSamples(target.id);
		return samples.length > 0 ? {...problem, samples} : problem;
	}
	if (target.site === "codeforces") {
		// Codeforces は自動の取得を断ることが多い。断る代わりに、問題文の無い確認のページを返すこともある
		const page = await atcoder.httpGetText(target.url).catch((error: unknown) => {
			if (error instanceof atcoder.HttpStatusError && error.status === 403) return "";
			throw error;
		});
		const problem = codeforcesPage(page);
		if (problem.paragraphs!.length > 0) return problem;
		throw new AppError("external", `Codeforces did not return the statement of ${target.url}.`, {
			hint: "It often blocks automated requests, so try again later, or write gen.json by hand.",
		});
	}
	const parse = target.site === "atcoder" ? atcoderPage : yukicoderPage;
	return parse(await atcoder.httpGetText(target.url, target.site === "atcoder" ? atcoder.toCookieHeader() : ""));
}
